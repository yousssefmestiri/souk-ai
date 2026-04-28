<?php

namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Support\Facades\Schema;

class Category extends Model {
    use HasUuids;
    protected $fillable = ['parent_id', 'name_fr', 'name_ar', 'name_en', 'slug', 'icon', 'logo', 'cover', 'isActive', 'position'];
    protected $casts = ['isActive' => 'boolean'];

    public function parent() { return $this->belongsTo(Category::class, 'parent_id'); }
    public function children() {
        $query = $this->hasMany(Category::class, 'parent_id');

        if (self::supportsPositioning()) {
            $query->orderBy('position');
        }

        return $query->orderBy('name_fr');
    }
    public function products() { return $this->belongsToMany(Product::class); }

    public static function supportsPositioning(): bool
    {
        static $supportsPositioning;

        return $supportsPositioning ??= Schema::hasColumn('categories', 'position');
    }
}
