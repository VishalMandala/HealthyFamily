'use client';

import React, { useEffect, useState } from 'react';
import { getAllContent, createContent, updateContentStatus, deleteContent } from '@/app/actions/admin-content';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { BookOpen, FileEdit, Trash2, Globe, Clock, Loader2, Save, Send } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminContentPage() {
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  
  // Composer state
  const [isComposing, setIsComposing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await getAllContent();
      setArticles(data || []);
    } catch (error) {
      toast.error('Failed to load content');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, status: any) => {
    setProcessingId(id);
    try {
      await updateContentStatus(id, status);
      toast.success(`Article marked as ${status}`);
      setArticles(prev => prev.map(t => t.id === id ? { ...t, status } : t));
    } catch (error) {
      toast.error('Failed to update article');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this article?')) return;
    
    setProcessingId(id);
    try {
      await deleteContent(id);
      toast.success('Article deleted');
      setArticles(prev => prev.filter(t => t.id !== id));
    } catch (error) {
      toast.error('Failed to delete article');
    } finally {
      setProcessingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const formData = new FormData(e.currentTarget);
      await createContent(formData);
      toast.success('Content saved successfully');
      setIsComposing(false);
      loadData(); // Reload to get new article with generated ID and Date
    } catch (error) {
      toast.error('Failed to save content');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Content Manager</h1>
          <p className="text-muted-foreground mt-1">Publish health articles, FAQs, and guides for families.</p>
        </div>
        <Button onClick={() => setIsComposing(!isComposing)}>
          <FileEdit className="w-4 h-4 mr-2" />
          {isComposing ? 'Cancel Composer' : 'Write Article'}
        </Button>
      </div>

      {isComposing && (
        <Card className="border-primary/20 shadow-sm bg-primary/5 dark:bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileEdit className="w-5 h-5 text-primary" />
              Content Composer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Article Title</label>
                  <Input name="title" placeholder="e.g., Understanding Infant Nutrition" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Category</label>
                  <select 
                    name="category" 
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    required
                  >
                    <option value="health_tips">Health Tips</option>
                    <option value="faq">FAQ</option>
                    <option value="guides">Guides</option>
                    <option value="platform_updates">Platform Updates</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Content Body</label>
                <Textarea 
                  name="content" 
                  placeholder="Write your article content here... (Markdown supported)" 
                  className="min-h-[200px]"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button 
                  type="submit" 
                  name="status" 
                  value="draft"
                  variant="outline"
                  disabled={isSubmitting}
                >
                  <Save className="w-4 h-4 mr-2" /> Save Draft
                </Button>
                <Button 
                  type="submit" 
                  name="status" 
                  value="published"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                  Publish Now
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : articles.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((article) => (
            <Card key={article.id} className="flex flex-col overflow-hidden transition-all hover:shadow-md">
              <div className="p-6 flex-1 space-y-4">
                <div className="flex items-start justify-between">
                  <Badge variant={article.status === 'published' ? 'default' : 'secondary'} className={article.status === 'published' ? 'bg-green-500 hover:bg-green-600' : ''}>
                    {article.status === 'published' ? <Globe className="w-3 h-3 mr-1" /> : <Save className="w-3 h-3 mr-1" />}
                    {article.status.charAt(0).toUpperCase() + article.status.slice(1)}
                  </Badge>
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">{article.category.replace('_', ' ')}</span>
                </div>
                
                <div>
                  <h3 className="font-bold text-lg line-clamp-2">{article.title}</h3>
                  <p className="text-sm text-muted-foreground mt-2 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {new Date(article.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="text-sm text-muted-foreground line-clamp-3 relative">
                  {article.content}
                  <div className="absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-card to-transparent pointer-events-none" />
                </div>
              </div>
              
              <div className="bg-muted/30 p-4 border-t border-border/50 flex items-center justify-between gap-2">
                {article.status === 'draft' ? (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => handleStatusUpdate(article.id, 'published')}
                    disabled={processingId === article.id}
                  >
                    {processingId === article.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Globe className="w-4 h-4 mr-2" />}
                    Publish
                  </Button>
                ) : (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => handleStatusUpdate(article.id, 'draft')}
                    disabled={processingId === article.id}
                  >
                    {processingId === article.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                    Unpublish
                  </Button>
                )}
                
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  onClick={() => handleDelete(article.id)}
                  disabled={processingId === article.id}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <BookOpen className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-foreground">Content Library Empty</h3>
            <p className="text-muted-foreground mt-2 max-w-md mx-auto">
              There are no articles published yet. Click "Write Article" to create health tips, FAQs, or guides for your users.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
