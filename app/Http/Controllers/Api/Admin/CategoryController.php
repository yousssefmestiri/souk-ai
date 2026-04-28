<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        // Get top-level categories with their immediate children
        $categories = Category::with('children')
            ->whereNull('parent_id');

        if ($this->supportsPositioning()) {
            $categories->orderBy('position');
        }

        $categories = $categories
            ->orderBy('name_fr')
            ->get();

        return response()->json($categories);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'parent_id' => 'nullable|exists:categories,id',
            'name_fr' => 'required|string|max:255',
            'name_ar' => 'required|string|max:255',
            'name_en' => 'required|string|max:255',
            'icon' => 'nullable|string',
            'logo' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:2048',
            'cover' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:4096',
            'isActive' => 'boolean'
        ]);

        $data = $request->except(['logo', 'cover']);
        $data['slug'] = Str::slug($request->name_en) . '-' . uniqid();

        if ($this->supportsPositioning()) {
            $data['position'] = Category::where('parent_id', $request->parent_id)->max('position') + 1;
        }

        if ($request->hasFile('logo')) {
            $path = $request->file('logo')->store('categories/logos', 'public');
            $data['logo'] = $path;
        }

        if ($request->hasFile('cover')) {
            $path = $request->file('cover')->store('categories/covers', 'public');
            $data['cover'] = $path;
        }

        $category = Category::create($data);

        return response()->json($category, 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Category $category)
    {
        return response()->json($category->load(['children', 'parent']));
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Category $category)
    {
        $request->validate([
            'parent_id' => 'nullable|exists:categories,id',
            'name_fr' => 'sometimes|required|string|max:255',
            'name_ar' => 'sometimes|required|string|max:255',
            'name_en' => 'sometimes|required|string|max:255',
            'icon' => 'nullable|string',
            'logo' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:2048',
            'cover' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:4096',
            'isActive' => 'boolean'
        ]);

        $data = $request->except(['logo', 'cover']);
        $parentChanged = $request->has('parent_id') && $request->parent_id !== $category->parent_id;

        if ($request->hasFile('logo')) {
            if ($category->logo) {
                Storage::disk('public')->delete($category->logo);
            }
            $path = $request->file('logo')->store('categories/logos', 'public');
            $data['logo'] = $path;
        }

        if ($request->hasFile('cover')) {
            if ($category->cover) {
                Storage::disk('public')->delete($category->cover);
            }
            $path = $request->file('cover')->store('categories/covers', 'public');
            $data['cover'] = $path;
        }

        if ($request->has('name_en') && $request->name_en !== $category->name_en) {
            $data['slug'] = Str::slug($request->name_en) . '-' . uniqid();
        }

        if ($parentChanged && $this->supportsPositioning()) {
            $data['position'] = Category::where('parent_id', $request->parent_id)->max('position') + 1;
        }

        $category->update($data);

        return response()->json($category);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Category $category)
    {
        if ($category->logo) {
            Storage::disk('public')->delete($category->logo);
        }
        if ($category->cover) {
            Storage::disk('public')->delete($category->cover);
        }
        
        // Handle children? The schema has nullOnDelete, so children will become top-level categories.
        // If we want to delete children too, we should do it here. 
        // For now, let's keep it as per schema (nullOnDelete).
        
        $category->delete();

        return response()->json(['message' => 'Category deleted successfully']);
    }

    /**
     * Get all categories for select inputs (flattened or nested).
     */
    public function list()
    {
        $query = Category::query();

        if ($this->supportsPositioning()) {
            $query->orderBy('position');
        }

        $columns = ['id', 'name_en', 'name_fr', 'name_ar', 'parent_id', 'slug', 'isActive', 'logo'];

        if ($this->supportsPositioning()) {
            $columns[] = 'position';
        }

        return response()->json(
            $query->orderBy('name_fr')->get($columns)
        );
    }

    public function reorder(Request $request)
    {
        if (! $this->supportsPositioning()) {
            return response()->json([
                'message' => 'Category ordering is unavailable until the position migration is applied.',
            ], 409);
        }

        $validated = $request->validate([
            'parent_id' => 'nullable',
            'ordered_ids' => ['required', 'array', 'min:1'],
            'ordered_ids.*' => ['required', 'uuid', Rule::exists('categories', 'id')],
        ]);

        $categories = Category::whereIn('id', $validated['ordered_ids'])->get(['id', 'parent_id'])->keyBy('id');

        if ($categories->count() !== count($validated['ordered_ids'])) {
            return response()->json(['message' => 'Some categories were not found.'], 422);
        }

        foreach ($validated['ordered_ids'] as $categoryId) {
            if (($categories[$categoryId]->parent_id ?? null) !== $validated['parent_id']) {
                return response()->json(['message' => 'Categories must share the same parent to be reordered.'], 422);
            }
        }

        foreach ($validated['ordered_ids'] as $index => $categoryId) {
            Category::whereKey($categoryId)->update(['position' => $index + 1]);
        }

        return response()->json(['message' => 'Categories reordered successfully.']);
    }

    protected function supportsPositioning(): bool
    {
        static $supportsPositioning;

        return $supportsPositioning ??= Schema::hasColumn('categories', 'position');
    }
}
