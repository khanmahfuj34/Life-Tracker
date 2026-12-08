'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CategoryType,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
} from '@/shared';
import { Lock, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { financeService } from '@/services/finance.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOfflineStore } from '@/stores/offline.store';

export default function CategoriesPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isOnline = useOfflineStore((s) => s.isOnline);
  const useLiveApi = Boolean(user && isOnline);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => financeService.listCategories(),
    enabled: useLiveApi,
  });

  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [type, setType] = React.useState<CategoryType>(CategoryType.EXPENSE);
  const [color, setColor] = React.useState('#059669');
  const [error, setError] = React.useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () => financeService.createCategory({ name: name.trim(), type, color }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      setName('');
      setOpen(false);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Unable to create category');
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => financeService.deactivateCategory(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  const allCategories = React.useMemo(() => {
    if (useLiveApi && categoriesQuery.data) {
      return categoriesQuery.data;
    }
    return [
      ...DEFAULT_EXPENSE_CATEGORIES.map((c) => ({
        id: c.name,
        name: c.name,
        type: c.type,
        color: c.color,
        isDefault: true,
      })),
      ...DEFAULT_INCOME_CATEGORIES.map((c) => ({
        id: c.name,
        name: c.name,
        type: c.type,
        color: c.color,
        isDefault: true,
      })),
    ];
  }, [useLiveApi, categoriesQuery.data]);

  const expenseCategories = allCategories.filter((c) => c.type === CategoryType.EXPENSE);
  const incomeCategories = allCategories.filter((c) => c.type === CategoryType.INCOME);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Category name is required');
      return;
    }
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
          <p className="text-sm text-muted-foreground">
            System default income & expense categories plus custom user categories
          </p>
        </div>

        {useLiveApi && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                Add Custom Category
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Custom Category</DialogTitle>
                <DialogDescription>
                  Custom categories can be deactivated anytime without affecting historical records.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="cat-name">Category Name</Label>
                  <Input
                    id="cat-name"
                    placeholder="Coffee & Snacks"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Type</Label>
                    <Select value={type} onValueChange={(v) => setType(v as CategoryType)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={CategoryType.EXPENSE}>Expense</SelectItem>
                        <SelectItem value={CategoryType.INCOME}>Income</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cat-color">Color</Label>
                    <Input
                      id="cat-color"
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? 'Saving...' : 'Create Category'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Tabs defaultValue="EXPENSE">
        <TabsList>
          <TabsTrigger value="EXPENSE">Expense ({expenseCategories.length})</TabsTrigger>
          <TabsTrigger value="INCOME">Income ({incomeCategories.length})</TabsTrigger>
        </TabsList>

        {[
          { key: 'EXPENSE', list: expenseCategories, label: 'Expense category' },
          { key: 'INCOME', list: incomeCategories, label: 'Income category' },
        ].map((tab) => (
          <TabsContent key={tab.key} value={tab.key}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tab.list.map((category) => (
                <Card key={category.id}>
                  <CardHeader className="flex flex-row items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      <div>
                        <CardTitle className="text-sm">{category.name}</CardTitle>
                        <CardDescription className="text-xs">{tab.label}</CardDescription>
                      </div>
                    </div>
                    {category.isDefault ? (
                      <Badge variant="secondary" className="gap-1 text-[11px]">
                        <Lock className="h-3 w-3" />
                        Default
                      </Badge>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => deactivateMutation.mutate(category.id)}
                        title="Deactivate custom category"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </CardHeader>
                </Card>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      <Card>
        <CardContent className="p-4 text-xs text-muted-foreground">
          System default categories are read-only per PRD Section 5.3. Custom categories can be
          created and deactivated cleanly.
        </CardContent>
      </Card>
    </div>
  );
}
