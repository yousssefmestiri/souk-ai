<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->unsignedInteger('position')->default(0)->after('cover');
        });

        $categories = DB::table('categories')
            ->select(['id', 'parent_id'])
            ->orderByRaw('CASE WHEN parent_id IS NULL THEN 0 ELSE 1 END')
            ->orderBy('parent_id')
            ->orderBy('created_at')
            ->get();

        $positionsByParent = [];

        foreach ($categories as $category) {
            $parentKey = $category->parent_id ?? 'root';
            $positionsByParent[$parentKey] = ($positionsByParent[$parentKey] ?? 0) + 1;

            DB::table('categories')
                ->where('id', $category->id)
                ->update(['position' => $positionsByParent[$parentKey]]);
        }
    }

    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn('position');
        });
    }
};
