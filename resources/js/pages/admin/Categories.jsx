import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import CardBox from '@/components/shared/CardBox';
import AdminPageLayout from '@/components/shared/AdminPageLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Plus, Pencil, Trash2, Search, Layers,
    CheckCircle2, XCircle, ChevronDown, ChevronRight, FolderTree,
    FolderOpen, Eye, RefreshCw, List
} from 'lucide-react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import Modal from '@/components/shared/Modal';
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from 'framer-motion';
import {
    DndContext,

    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay,
    closestCorners,
} from '@dnd-kit/core';
import { restrictToWindowEdges } from '@dnd-kit/modifiers';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import { useSidebar } from '@/context/SidebarContext';

const flattenCategories = (items, parent = null) => {
    let flat = [];
    if (!items) return flat;
    items.forEach(item => {
        flat.push({
            ...item,
            parentName: parent ? parent.name_fr : '-',
            parentId: parent ? parent.id : null
        });
        if (item.children && item.children.length > 0) {
            flat = flat.concat(flattenCategories(item.children, item));
        }
    });
    return flat;
};

const CategoryRow = ({ category, navigate, handleViewChildren, handleEdit, handleDelete, isOverlay = false, ...props }) => {
    return (
        <TableRow 
            {...props}
            className={cn(
                "group transition-all duration-300 border-border/40",
                !isOverlay && "hover:bg-primary/5",
                isOverlay && "bg-background/80 backdrop-blur-md shadow-2xl border-primary/20 scale-[1.02] cursor-grabbing",
            )}
        >
            <TableCell className="w-12">
                <div 
                    className={cn(
                        "p-2 text-muted-foreground transition-colors",
                        isOverlay ? "cursor-grabbing text-primary" : "cursor-grab hover:text-primary"
                    )}
                >
                    <Layers size={18} />
                </div>
            </TableCell>
            <TableCell className="w-16">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center overflow-hidden border border-primary/10">
                    {category.logo ? (
                        <img
                            src={`/storage/${category.logo}`}
                            alt=""
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <FolderTree size={18} className="text-primary" />
                    )}
                </div>
            </TableCell>
            <TableCell>
                <div className="min-w-[150px] text-start">
                    <p className="font-bold text-foreground text-sm leading-tight">{category.name_fr}</p>
                    <p className="text-[10px] text-muted-foreground font-medium">{category.name_ar}</p>
                </div>
            </TableCell>
            <TableCell>
                {category.parentName !== '-' ? (
                    <Badge variant="outline" className="text-[10px] font-medium bg-secondary/5 border-secondary/20 text-secondary italic">
                        {category.parentName}
                    </Badge>
                ) : (
                    <span className="text-[10px] text-muted-foreground/40 font-black uppercase tracking-tighter">Root</span>
                )}
            </TableCell>
            <TableCell>
                <code className="text-[10px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">/{category.slug}</code>
            </TableCell>
            <TableCell>
                {category.isActive ? (
                    <Badge variant="success" className="text-[10px]">Active</Badge>
                ) : (
                    <Badge variant="destructive" className="text-[10px]">Inactive</Badge>
                )}
            </TableCell>
            <TableCell className="text-right">
                {!isOverlay && (
                    <div className="flex justify-end gap-1">
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 rounded-lg text-blue-500 hover:bg-blue-50"
                            onClick={() => handleViewChildren(category)}
                        >
                            <Eye size={14} />
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 rounded-lg text-amber-500 hover:bg-amber-50"
                            onClick={() => handleEdit(category)}
                        >
                            <Pencil size={14} />
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 rounded-lg text-rose-500 hover:bg-rose-50"
                            onClick={() => handleDelete(category)}
                        >
                            <Trash2 size={14} />
                        </Button>
                    </div>
                )}
            </TableCell>
        </TableRow>
    );
};

const SortableRow = ({ category, navigate, handleViewChildren, handleEdit, handleDelete }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: category.id });

    const style = {
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
    };

    return (
        <CategoryRow 
            ref={setNodeRef} 
            style={style} 
            category={category} 
            navigate={navigate}
            handleViewChildren={handleViewChildren}
            handleEdit={handleEdit}
            handleDelete={handleDelete}
            {...attributes} 
            {...listeners} 
        />
    );
};



const Categories = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { collapseSidebar, expandSidebar } = useSidebar();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [viewingCategory, setViewingCategory] = useState(null);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);

    useEffect(() => {
        collapseSidebar();
    }, []);

    const fetchCategories = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/categories');
            setCategories(response.data || []);
        } catch (error) {
            console.error('Error fetching categories:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    const handleDelete = async (category) => {
        if (!confirm(t('admin.categories.messages.confirmDelete', { name: category.name_en }) || `Confirm deletion of ${category.name_en}?`)) return;
        try {
            await api.delete(`/admin/categories/${category.id}`);
            fetchCategories();
        } catch (error) {
            console.error('Error deleting category:', error);
        }
    };

    const handleAdd = () => {
        navigate('/dashboard/categories/create');
    };

    const handleEdit = (category) => {
        navigate(`/dashboard/categories/${category.id}/edit`);
    };

    const flatCategories = flattenCategories(categories);

    const filteredCategories = flatCategories.filter(category => {
        const searchTerm = search.toLowerCase();
        return (
            category.name_en?.toLowerCase().includes(searchTerm) ||
            category.name_fr?.toLowerCase().includes(searchTerm) ||
            category.slug?.toLowerCase().includes(searchTerm) ||
            category.parentName?.toLowerCase().includes(searchTerm)
        );
    });

    const [activeCategory, setActiveCategory] = useState(null);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const handleDragStart = (event) => {
        const { active } = event;
        const category = categories.find(c => c.id === active.id);
        setActiveCategory(category);
    };

    const handleDragEnd = async (event) => {
        const { active, over } = event;
        setActiveCategory(null);
        if (!over || active.id === over.id) return;

        const oldIndex = categories.findIndex(c => c.id === active.id);
        const newIndex = categories.findIndex(c => c.id === over.id);

        const newCategories = arrayMove(categories, oldIndex, newIndex);
        setCategories(newCategories);

        try {
            await api.post('/admin/categories/reorder', {
                ids: newCategories.map(c => c.id)
            });
        } catch (error) {
            console.error("Error reordering categories:", error);
            fetchCategories();
        }
    };

    const handleViewChildren = (category) => {
        setViewingCategory(category);
        setIsViewModalOpen(true);
    };

    return (
        <AdminPageLayout
            title={t('admin.categories.title') || "Categories"}
            subtitle={t('admin.categories.subtitle') || "Manage product categories hierarchy"}
            icon={Layers}
            onAdd={handleAdd}
            addLabel={t('admin.categories.add') || "Add Category"}
        >
            <div className="space-y-6">
                {/* Toolbar */}
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="relative flex-1 max-w-md group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
                        <Input
                            placeholder={t('admin.categories.search') || "Search categories..."}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-12 h-12 bg-card border-border/60 rounded-2xl"
                        />
                    </div>

                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={fetchCategories} className="rounded-xl h-12 px-4 gap-2 font-bold">
                            <RefreshCw size={16} />
                            Refresh
                        </Button>
                    </div>
                </div>

                <CardBox className="overflow-hidden border-border/50 rounded-[32px]">
                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="text-center">
                                <RefreshCw className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
                                <p className="text-muted-foreground font-bold uppercase tracking-widest text-[10px]">Loading categories...</p>
                            </div>
                        </div>
                    ) : filteredCategories.length === 0 ? (
                        <div className="text-center py-20">
                            <FolderTree className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-30" />
                            <p className="text-muted-foreground font-bold uppercase tracking-widest text-xs">
                                {search ? 'No matching categories found' : 'No categories yet'}
                            </p>
                        </div>
                    ) : (
                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCorners}
                            onDragStart={handleDragStart}
                            onDragEnd={handleDragEnd}
                        >
                            <Table>
                                <TableHeader className="bg-muted/30">
                                    <TableRow className="border-border/50">
                                        <TableHead className="w-12"></TableHead>
                                        <TableHead className="w-16 py-5 px-6 text-[11px] font-black uppercase tracking-widest text-muted-foreground">Icon</TableHead>
                                        <TableHead className="py-5 px-6 text-[11px] font-black uppercase tracking-widest text-muted-foreground">Name</TableHead>
                                        <TableHead className="py-5 px-6 text-[11px] font-black uppercase tracking-widest text-muted-foreground">Parent</TableHead>
                                        <TableHead className="py-5 px-6 text-[11px] font-black uppercase tracking-widest text-muted-foreground">Slug</TableHead>
                                        <TableHead className="py-5 px-6 text-[11px] font-black uppercase tracking-widest text-muted-foreground">Status</TableHead>
                                        <TableHead className="py-5 px-6 text-right text-[11px] font-black uppercase tracking-widest text-muted-foreground">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    <SortableContext 
                                        items={filteredCategories.map(c => c.id)} 
                                        strategy={verticalListSortingStrategy}
                                    >
                                        {filteredCategories.map((category) => (
                                            <SortableRow 
                                                key={category.id} 
                                                category={category} 
                                                navigate={navigate}
                                                handleViewChildren={handleViewChildren}
                                                handleEdit={handleEdit}
                                                handleDelete={handleDelete}
                                            />
                                        ))}
                                    </SortableContext>
                                </TableBody>
                            </Table>

                            <DragOverlay modifiers={[restrictToWindowEdges]}>
                                {activeCategory ? (
                                    <div className="w-full bg-card/80 backdrop-blur-md rounded-2xl border border-primary/20 shadow-2xl">
                                        <Table>
                                            <TableBody>
                                                <CategoryRow 
                                                    category={activeCategory} 
                                                    isOverlay 
                                                />
                                            </TableBody>
                                        </Table>
                                    </div>
                                ) : null}
                            </DragOverlay>
                        </DndContext>
                    )}
                </CardBox>

                {/* View Children Modal */}
                <Modal
                    isOpen={isViewModalOpen}
                    onClose={() => setIsViewModalOpen(false)}
                    title={`Subcategories of ${viewingCategory?.name_fr}`}
                    subtitle="List of direct child categories for this category"
                    icon={List}
                    maxWidth="max-w-2xl"
                >
                    <div className="mt-2">
                        {viewingCategory?.children && viewingCategory.children.length > 0 ? (
                            <div className="space-y-3">
                                {viewingCategory.children.map((child) => (
                                    <div
                                        key={child.id}
                                        className="flex items-center justify-between p-4 rounded-2xl border border-border/50 bg-muted/20 hover:bg-muted/40 transition-all hover:scale-[1.01]"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                                                {child.logo ? (
                                                    <img src={`/storage/${child.logo}`} className="w-full h-full object-cover rounded-xl" />
                                                ) : (
                                                    <FolderTree size={18} className="text-primary" />
                                                )}
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-foreground">{child.name_fr}</p>
                                                <code className="text-[10px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">/{child.slug}</code>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {child.isActive ? (
                                                <Badge variant="success" className="text-[10px]">Active</Badge>
                                            ) : (
                                                <Badge variant="destructive" className="text-[10px]">Inactive</Badge>
                                            )}
                                            <Button 
                                                size="sm" 
                                                color="warning" 
                                                className="h-9 w-9 p-0 rounded-lg" 
                                                onClick={() => {
                                                    handleEdit(child);
                                                    setIsViewModalOpen(false);
                                                }}
                                            >
                                                <Pencil size={14} />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-16 border-2 border-dashed border-border/40 rounded-3xl bg-muted/5">
                                <div className="w-16 h-16 bg-muted/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <FolderOpen className="w-8 h-8 text-muted-foreground opacity-40" />
                                </div>
                                <p className="text-muted-foreground font-bold uppercase tracking-widest text-xs">No subcategories found.</p>
                                <Button
                                    variant="link"
                                    className="mt-4 text-primary font-bold"
                                    onClick={() => {
                                        navigate(`/dashboard/categories/create?parent=${viewingCategory?.id}`);
                                        setIsViewModalOpen(false);
                                    }}
                                >
                                    <Plus size={16} className="mr-1" />
                                    Create the first one
                                </Button>
                            </div>
                        )}
                    </div>
                </Modal>
            </div>
        </AdminPageLayout>
    );
};

export default Categories;
