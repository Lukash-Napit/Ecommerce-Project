import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { adminApi } from "../api";
import type { Category } from "../types";
import {
  Badge,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
} from "../AdminUI";

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      setCategories(await adminApi.getCategories());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load categories."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();

    if (!name.trim()) return;

    try {
      await adminApi.createCategory({
        name: name.trim(),
        description: description.trim(),
      });

      setName("");
      setDescription("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add category.");
    }
  };

  const handleToggle = async (category: Category) => {
    try {
      const updated = await adminApi.setCategoryActive(
        category.id,
        !category.active
      );
      setCategories((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handleDelete = async (category: Category) => {
    const confirmed = window.confirm(`Delete the "${category.name}" category?`);
    if (!confirmed) return;

    try {
      await adminApi.deleteCategory(category.id);
      setCategories((prev) => prev.filter((item) => item.id !== category.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  if (loading) return <LoadingState />;
  if (error && categories.length === 0) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  return (
    <>
      <PageHeader
        title="Categories"
        description="Organize creator discovery categories shown on Explore."
      />

      {error ? (
        <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="p-5">
          <h2 className="text-base font-bold text-slate-950">Add category</h2>
          <p className="mt-1 text-xs text-slate-500">
            New categories become available immediately.
          </p>

          <form onSubmit={handleAdd} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="category-name"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Name
              </label>
              <input
                id="category-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                required
              />
            </div>

            <div>
              <label
                htmlFor="category-description"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Description
              </label>
              <textarea
                id="category-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={3}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-800"
            >
              Add category
            </button>
          </form>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          {categories.map((category) => (
            <Card key={category.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">{category.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    /{category.slug}
                  </p>
                </div>

                <Badge tone={category.active ? "green" : "slate"}>
                  {category.active ? "Active" : "Hidden"}
                </Badge>
              </div>

              <p className="mt-3 min-h-[40px] text-sm text-slate-500">
                {category.description || "No description."}
              </p>

              <p className="mt-3 text-xs font-medium text-slate-500">
                {category.creatorsCount} creators
              </p>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggle(category)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {category.active ? "Hide" : "Show"}
                </button>

                <button
                  type="button"
                  onClick={() => void handleDelete(category)}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}