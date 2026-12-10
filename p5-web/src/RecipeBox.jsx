import { useCallback, useEffect, useState } from 'react';
import { createRecipe, deleteRecipe, listRecipes } from './api.js';

const CATEGORIES = ['breakfast', 'lunch', 'dinner', 'dessert'];
const EMPTY = { title: '', category: 'dinner', ingredients: '', instructions: '' };

export default function RecipeBox() {
  const [recipes, setRecipes] = useState([]);
  const [filter, setFilter] = useState('');
  const [draft, setDraft] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setProblem('');
    try {
      setRecipes(await listRecipes(filter));
    } catch (error) {
      setProblem(error.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  async function handleAdd(event) {
    event.preventDefault();
    setSaving(true);
    setProblem('');

    try {
      // One ingredient per line. The API wants an array of non-empty
      // strings, so split and drop the blanks here.
      const ingredients = draft.ingredients
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      await createRecipe({
        title: draft.title.trim(),
        category: draft.category,
        ingredients,
        instructions: draft.instructions.trim(),
      });

      setDraft(EMPTY);
      await load();
    } catch (error) {
      setProblem(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setProblem('');
    try {
      await deleteRecipe(id);
      await load();
    } catch (error) {
      setProblem(error.message);
    }
  }

  return (
    <>
      <section className="card">
        <h2>Add a recipe</h2>
        <form onSubmit={handleAdd}>
          <label htmlFor="title">Title</label>
          <input
            id="title"
            value={draft.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            maxLength={120}
            required
          />

          <label htmlFor="category">Category</label>
          <select
            id="category"
            value={draft.category}
            onChange={(event) => setDraft({ ...draft, category: event.target.value })}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <label htmlFor="ingredients">Ingredients — one per line</label>
          <textarea
            id="ingredients"
            rows={4}
            value={draft.ingredients}
            onChange={(event) => setDraft({ ...draft, ingredients: event.target.value })}
            required
          />

          <label htmlFor="instructions">Instructions</label>
          <textarea
            id="instructions"
            rows={3}
            value={draft.instructions}
            onChange={(event) => setDraft({ ...draft, instructions: event.target.value })}
            maxLength={3000}
            required
          />

          <button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Add recipe'}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="row">
          <h2>Your recipes</h2>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="">all categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>

        {problem && <p className="problem" role="alert">{problem}</p>}

        {loading && <p className="muted">Loading…</p>}

        {!loading && recipes.length === 0 && (
          <p className="muted">
            {filter ? `No ${filter} recipes yet.` : 'No recipes yet. Add your first one above.'}
          </p>
        )}

        <ul className="recipes">
          {recipes.map((recipe) => (
            <li key={recipe.id}>
              <div className="row">
                <h3>{recipe.title}</h3>
                <span className="tag">{recipe.category}</span>
              </div>
              <ul className="ingredients">
                {recipe.ingredients.map((ingredient, index) => (
                  <li key={index}>{ingredient}</li>
                ))}
              </ul>
              <p>{recipe.instructions}</p>
              <button type="button" className="danger" onClick={() => handleDelete(recipe.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
