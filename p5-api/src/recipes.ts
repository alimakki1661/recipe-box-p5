import { Router } from 'express';
import { requireAuth, requireUser } from './auth.js';
import { HttpError } from './errors.js';
import { validateCategory, validateId, validateRecipe } from './validation.js';

export const recipes = Router();

// Track A: there is no ownership code below this line. Every query runs
// through req.db, which talks to Postgres as the signed-in user, and the
// RLS policies on public.recipes decide what that user may see or change.
// Reading is private in this app: the select policy returns only rows
// whose user_id matches auth.uid().
recipes.use(requireAuth);

recipes.get('/', async (req, res) => {
  const { db } = requireUser(req);
  const category = req.query.category === undefined || req.query.category === ''
    ? undefined
    : validateCategory(req.query.category);

  let query = db.from('recipes').select('*')
    .order('created_at', { ascending: false })
    .order('id');

  if (category !== undefined) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;
  if (error) throw error;
  res.json(data);
});

recipes.get('/:id', async (req, res) => {
  const { db } = requireUser(req);
  const id = validateId(req.params.id);

  const { data, error } = await db.from('recipes')
    .select('*').eq('id', id).maybeSingle();

  if (error) throw error;
  // Another user's recipe is filtered out by the select policy, so it
  // simply is not found. The API never confirms that the row exists.
  if (!data) throw new HttpError(404, 'Recipe not found.');
  res.json(data);
});

recipes.post('/', async (req, res) => {
  const { userId, db } = requireUser(req);
  const recipe = validateRecipe(req.body);

  // The owner comes from the verified token. validateRecipe rejects a
  // body carrying its own user_id, and the insert policy's WITH CHECK
  // refuses any row whose user_id is not auth.uid() — so a caller cannot
  // write a recipe into someone else's box even if this line were wrong.
  const { data, error } = await db.from('recipes')
    .insert({ ...recipe, user_id: userId }).select().single();

  if (error) throw error;
  res.location(`/api/recipes/${data.id}`).status(201).json(data);
});

recipes.put('/:id', async (req, res) => {
  const { db } = requireUser(req);
  const id = validateId(req.params.id);
  const recipe = validateRecipe(req.body);

  // No user_id filter: the update policy matches zero rows when the
  // recipe belongs to someone else, so the row is never written to.
  const { data, error } = await db.from('recipes')
    .update(recipe).eq('id', id).select().maybeSingle();

  if (error) throw error;
  if (!data) throw new HttpError(404, 'Recipe not found.');
  res.json(data);
});

recipes.delete('/:id', async (req, res) => {
  const { db } = requireUser(req);
  const id = validateId(req.params.id);

  // Same again: the delete policy, not this code, is what refuses.
  const { data, error } = await db.from('recipes')
    .delete().eq('id', id).select('id').maybeSingle();

  if (error) throw error;
  if (!data) throw new HttpError(404, 'Recipe not found.');
  res.json({ deleted: true, id: data.id });
});
