import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import api from '@/lib/api';
import CardBox from '@/components/shared/CardBox';
import AdminPageLayout from '@/components/shared/AdminPageLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    ArrowLeft, ShoppingCart, Package, Truck, 
    CheckCircle2, XCircle, Clock, Activity,
    MoreVertical, Trash2, Edit2, Plus, 
    User, Phone, MapPin, DollarSign,
    RefreshCcw, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    DndContext,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay,
    closestCorners,
    useDroppable,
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
import { cn } from "@/lib/utils";

const ITEM_STATUSES = [
    { id: 'yet_to_process', label: 'Yet to Process', color: 'text-amber-500', bg: 'bg-amber-500/10', icon: Clock },
    { id: 'in_progress', label: 'In Progress', color: 'text-blue-500', bg: 'bg-blue-500/10', icon: Activity },
    { id: 'packed', label: 'Packed', color: 'text-indigo-500', bg: 'bg-indigo-500/10', icon: Package },
    { id: 'shipped', label: 'Shipped', color: 'text-purple-500', bg: 'bg-purple-500/10', icon: Truck },
    { id: 'delivered', label: 'Delivered', color: 'text-emerald-500', bg: 'bg-emerald-500/10', icon: CheckCircle2 },
    { id: 'returned', label: 'Returned', color: 'text-rose-500', bg: 'bg-rose-500/10', icon: XCircle },
];

const OrderItemCard = ({ item, isDragging, isOverlay, ...props }) => {
    return (
        <div
            {...props}
            className={cn(
                "p-4 bg-card border border-border/50 rounded-2xl shadow-sm transition-all mb-3",
                !isOverlay && "hover:shadow-md cursor-grab active:cursor-grabbing",
                isOverlay && "shadow-2xl border-primary/40 scale-[1.05] cursor-grabbing bg-card/90 backdrop-blur-md",
                isDragging && !isOverlay && "opacity-30"
            )}
        >
            <div className="flex gap-4">
                <div className="w-16 h-16 rounded-xl bg-muted overflow-hidden flex-shrink-0">
                    {item.product?.albums?.[0] ? (
                        <img src={`/storage/${item.product.albums[0].file}`} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                            <Package size={24} />
                        </div>
                    )}
                </div>
                <div className="flex-1 min-w-0 text-start">
                    <p className="font-bold text-sm truncate">{item.product?.name_fr || item.product?.name_en}</p>
                    <p className="text-[10px] text-muted-foreground font-mono mt-0.5">SKU: {item.product?.sku || 'N/A'}</p>
                    <div className="flex items-center justify-between mt-2">
                        <span className="text-xs font-black text-primary">x{item.quantity}</span>
                        <span className="text-xs font-bold">{item.price * item.quantity} TND</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

const SortableItem = ({ item }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: item.id });

    const style = {
        transform: CSS.Translate.toString(transform),
        transition,
    };

    return (
        <div ref={setNodeRef} style={style}>
            <OrderItemCard 
                item={item} 
                isDragging={isDragging}
                {...attributes} 
                {...listeners} 
            />
        </div>
    );
};

const KanbanColumn = ({ status, items }) => {
    const { setNodeRef } = useDroppable({
        id: status.id,
    });

    return (
        <div 
            ref={setNodeRef}
            className="flex flex-col w-80 flex-shrink-0 bg-muted/30 rounded-[32px] p-4 border border-border/40 min-h-[500px]"
        >
            <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${status.bg.replace('/10', '')}`} />
                    <h3 className="text-sm font-black uppercase tracking-widest text-foreground">{status.label}</h3>
                    <Badge variant="secondary" className="rounded-lg h-5 px-1.5 text-[10px]">{items.length}</Badge>
                </div>
            </div>

            <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
                <div className="flex-1 overflow-y-auto scrollbar-hide">
                    {items.map(item => (
                        <SortableItem key={item.id} item={item} statusConfig={status} />
                    ))}
                    {items.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-40">
                            <Package size={32} className="mb-2" />
                            <p className="text-[10px] font-black uppercase tracking-tighter">No items</p>
                        </div>
                    )}
                </div>
            </SortableContext>
        </div>
    );
};

const OrderItemDetails = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { orderId } = useParams();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeId, setActiveId] = useState(null);

    const fetchOrder = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/admin/orders/${orderId}`);
            setOrder(response.data);
        } catch (error) {
            console.error('Error fetching order:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrder();
    }, [orderId]);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragStart = (event) => {
        setActiveId(event.active.id);
    };

    const handleDragEnd = async (event) => {
        const { active, over } = event;
        setActiveId(null);

        if (!over) return;

        const itemId = active.id;
        const overId = over.id;

        // Find the target status
        let newStatus = null;
        if (ITEM_STATUSES.find(s => s.id === overId)) {
            newStatus = overId;
        } else {
            // Dropped over an item, find its status
            const overItem = order.items.find(i => i.id === overId);
            if (overItem) newStatus = overItem.status;
        }

        if (newStatus) {
            const item = order.items.find(i => i.id === itemId);
            if (item && item.status !== newStatus) {
                try {
                    await api.post(`/admin/orders/${orderId}/items/${itemId}/status`, { status: newStatus });
                    fetchOrder();
                } catch (error) {
                    console.error("Error updating item status:", error);
                }
            }
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <RefreshCcw className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    if (!order) return <div>Order not found</div>;

    return (
        <AdminPageLayout
            title="Order Items Management"
            subtitle={`Managing items for order ${order.order_number || order.id}`}
            icon={ShoppingCart}
        >
            <div className="space-y-6 text-start">
                <div className="flex items-center justify-between">
                    <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard/orders')} className="rounded-xl gap-2 font-bold">
                        <ArrowLeft size={16} /> Back to Board
                    </Button>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="rounded-xl font-bold">Edit Order</Button>
                        <Button size="sm" className="rounded-xl font-black bg-primary text-white">Actions</Button>
                    </div>
                </div>

                {/* Order Summary Header */}
                <CardBox className="p-8 border-border/50 rounded-[32px] bg-gradient-to-br from-card to-muted/20">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                                    <User className="text-primary" size={24} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Customer</p>
                                    <p className="text-lg font-black text-foreground">{order.client?.user?.name} {order.client?.user?.family_name}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Phone size={14} className="text-muted-foreground" />
                                <span className="text-sm font-bold">{order.client?.phone || 'No phone'}</span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center">
                                    <MapPin className="text-secondary" size={24} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Shipping Address</p>
                                    <p className="text-sm font-bold text-foreground leading-snug">
                                        {order.shipping_address || 'No address provided'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col items-end justify-center">
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Total Amount</p>
                            <div className="flex items-baseline gap-2">
                                <span className="text-4xl font-black text-primary">{order.totalAmount}</span>
                                <span className="text-sm font-black text-muted-foreground">TND</span>
                            </div>
                            <div className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 font-black text-[10px] uppercase`}>
                                <CheckCircle2 size={12} /> PAID
                            </div>
                        </div>
                    </div>
                </CardBox>

                {/* Items Kanban */}
                <div className="flex gap-6 overflow-x-auto pb-6 scrollbar-thin scrollbar-thumb-muted-foreground/20">
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCorners}
                        onDragStart={handleDragStart}
                        onDragEnd={handleDragEnd}
                    >
                        {ITEM_STATUSES.map(status => {
                            // Filter items based on status. Note: backend might use different status keys
                            // For now, we'll just distribute them or show all in 'yet_to_process' if mapping missing
                            const columnItems = order.items.filter(item => 
                                (item.status === status.id) || 
                                (status.id === 'yet_to_process' && !['in_progress', 'packed', 'shipped', 'delivered', 'returned'].includes(item.status))
                            );
                            
                            return (
                                <KanbanColumn 
                                    key={status.id} 
                                    status={status} 
                                    items={columnItems} 
                                />
                            );
                        })}
                        
                        <DragOverlay modifiers={[restrictToWindowEdges]}>
                            {activeId ? (
                                <OrderItemCard 
                                    item={order.items.find(i => i.id === activeId)} 
                                    isOverlay 
                                />
                            ) : null}
                        </DragOverlay>
                    </DndContext>
                </div>
            </div>
        </AdminPageLayout>
    );
};

export default OrderItemDetails;
