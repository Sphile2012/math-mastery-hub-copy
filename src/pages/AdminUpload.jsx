import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Upload,
  Video,
  Image as ImageIcon,
  X,
  Save,
  Trash2,
  Edit2,
  Plus,
  Clock,
  Eye,
  AlertCircle,
  CheckCircle,
  Users,
  Mail,
  Phone,
  GraduationCap,
  Shield,
  Building2,
  CreditCard,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { format } from 'date-fns';
import AdminStats from '../components/admin/AdminStats';

const grades = ['Grade 10', 'Grade 11', 'Grade 12'];
const tiers = ['Standard', 'Premium'];
const topics = ['Algebra', 'Functions', 'Geometry', 'Statistics', 'Trigonometry', 'Calculus', 'Number Patterns', 'Finance', 'Probability', 'Analytical Geometry', 'Other'];
const ADMIN_EMAIL = 'lusindisomabandla72@gmail.com';

// ─── User Detail Card ───────────────────────────────────────────────────────
function UserCard({ user: u }) {
  const [expanded, setExpanded] = useState(false);
  const now = new Date();
  const isAdmin = u.role === 'admin' || u.email === ADMIN_EMAIL;
  const trialActive = u.trial_end_date && new Date(u.trial_end_date) > now;
  const subActive = u.subscription_active && u.subscription_end_date && new Date(u.subscription_end_date) > now;

  const statusBadge = isAdmin
    ? { label: 'Admin', style: { background: 'rgba(34,211,238,0.15)', color: '#22d3ee' } }
    : subActive
    ? { label: 'Subscribed', style: { background: 'rgba(34,197,94,0.15)', color: '#4ade80' } }
    : trialActive
    ? { label: 'Trial', style: { background: 'rgba(251,191,36,0.15)', color: '#fbbf24' } }
    : { label: 'Expired', style: { background: 'rgba(239,68,68,0.15)', color: '#f87171' } };

  return (
    <div className="rounded-xl border overflow-hidden" style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }}>
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left"
      >
        <Avatar className="flex-shrink-0 w-9 h-9">
          <AvatarFallback style={{ background: 'linear-gradient(135deg,#7c3aed,#2563eb)', color: 'white', fontSize: '11px', fontWeight: '700' }}>
            {u.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-white text-sm">{u.full_name || 'Unknown'}</span>
            {u.username && <span className="text-xs text-slate-500">@{u.username}</span>}
            <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={statusBadge.style}>{statusBadge.label}</span>
          </div>
          <p className="text-xs text-slate-500 truncate">{u.email}</p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          {u.grade && <Badge variant="outline" className="text-xs border-white/10 text-slate-400">{u.grade}</Badge>}
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
      </button>

      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="px-4 pb-4 border-t"
          style={{ borderColor: 'rgba(255,255,255,0.06)' }}
        >
          <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {/* Contact */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Contact Info</p>
              <div className="flex items-center gap-2 text-slate-300">
                <Mail className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                <span className="truncate text-xs">{u.email}</span>
              </div>
              {u.phone_number && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Phone className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                  <span className="text-xs">{u.phone_number}</span>
                </div>
              )}
              {u.grade && (
                <div className="flex items-center gap-2 text-slate-300">
                  <GraduationCap className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                  <span className="text-xs">{u.grade}</span>
                </div>
              )}
            </div>

            {/* Subscription */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Subscription</p>
              {u.subscription_tier && (
                <div className="flex items-center gap-2 text-slate-300">
                  <CreditCard className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                  <span className="text-xs">{u.subscription_tier} Plan</span>
                </div>
              )}
              {u.trial_end_date && (
                <div className="text-xs text-slate-400">
                  Trial ends: {format(new Date(u.trial_end_date), 'dd MMM yyyy')}
                </div>
              )}
              {u.subscription_end_date && (
                <div className="text-xs text-slate-400">
                  Sub expires: {format(new Date(u.subscription_end_date), 'dd MMM yyyy')}
                </div>
              )}
              {u.created_date && (
                <div className="text-xs text-slate-500">
                  Joined: {format(new Date(u.created_date), 'dd MMM yyyy')}
                </div>
              )}
            </div>

            {/* Banking — admin eyes only */}
            {(u.bank_name || u.account_number) && (
              <div className="sm:col-span-2 mt-1 rounded-lg p-3 space-y-1.5" style={{ background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.15)' }}>
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  <p className="text-xs font-semibold text-amber-300 uppercase tracking-wider">Banking Details (Admin Only)</p>
                </div>
                {u.bank_name && <p className="text-xs text-slate-300"><span className="text-slate-500">Bank:</span> {u.bank_name}</p>}
                {u.account_holder && <p className="text-xs text-slate-300"><span className="text-slate-500">Holder:</span> {u.account_holder}</p>}
                {u.account_number && <p className="text-xs text-slate-300"><span className="text-slate-500">Account:</span> •••• {u.account_number.slice(-4)}</p>}
                {u.account_type && <p className="text-xs text-slate-300"><span className="text-slate-500">Type:</span> {u.account_type}</p>}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ─── Main Admin Page ─────────────────────────────────────────────────────────
export default function AdminUpload() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('videos');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [formData, setFormData] = useState({
    title: '', description: '', grade: '', tier: 'Standard',
    topic: '', customTopic: '', duration: '', video_url: '', thumbnail_url: '',
  });
  const [uploading, setUploading] = useState({ video: false, thumbnail: false });
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  const { data: videos = [], isLoading } = useQuery({
    queryKey: ['admin-videos'],
    queryFn: () => base44.entities.Video.list('-created_date', 200),
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list(),
    enabled: user?.role === 'admin' || user?.email === ADMIN_EMAIL,
  });

  const createVideoMutation = useMutation({
    mutationFn: async (data) => {
      const video = await base44.entities.Video.create(data);
      base44.functions.invoke('sendNewVideoNotifications', {
        video_id: video.id, video_title: data.title, grade: data.grade,
      }).catch(err => console.warn('Notification error:', err));
      return video;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-videos'] });
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      toast.success('Video uploaded! Notifications sent to students.');
      resetForm();
    },
    onError: (error) => toast.error(error.message || 'Upload failed'),
  });

  const updateVideoMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Video.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-videos'] });
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      toast.success('Video updated!');
      resetForm();
    },
    onError: (error) => toast.error(error.message || 'Update failed'),
  });

  const deleteVideoMutation = useMutation({
    mutationFn: (id) => base44.entities.Video.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-videos'] });
      queryClient.invalidateQueries({ queryKey: ['videos'] });
      setDeleteConfirm(null);
      toast.success('Video deleted.');
    },
    onError: (error) => toast.error(error.message || 'Delete failed'),
  });

  const resetForm = () => {
    setFormData({ title: '', description: '', grade: '', tier: 'Standard', topic: '', customTopic: '', duration: '', video_url: '', thumbnail_url: '' });
    setEditingVideo(null);
    setIsDialogOpen(false);
  };

  const handleFileUpload = async (file, type) => {
    try {
      setUploading(prev => ({ ...prev, [type]: true }));
      const maxSize = type === 'video' ? 500 * 1024 * 1024 : 5 * 1024 * 1024;
      if (file.size > maxSize) {
        toast.error(`File too large. Max: ${type === 'video' ? '500MB' : '5MB'}`);
        return;
      }
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, [`${type}_url`]: file_url }));
      toast.success(`${type === 'video' ? 'Video' : 'Thumbnail'} uploaded!`);
    } catch (error) {
      toast.error(`Upload failed: ${error.message}`);
    } finally {
      setUploading(prev => ({ ...prev, [type]: false }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.grade) {
      toast.error('Title and Grade are required');
      return;
    }
    const finalTopic = formData.topic === 'Other' ? formData.customTopic : formData.topic;
    const submitData = { ...formData, topic: finalTopic };
    delete submitData.customTopic;
    editingVideo
      ? updateVideoMutation.mutate({ id: editingVideo.id, data: submitData })
      : createVideoMutation.mutate(submitData);
  };

  const openEditDialog = (video) => {
    setEditingVideo(video);
    setFormData({
      title: video.title || '', description: video.description || '',
      grade: video.grade || '', tier: video.tier || 'Standard',
      topic: video.topic || '', customTopic: '', duration: video.duration || '',
      video_url: video.video_url || '', thumbnail_url: video.thumbnail_url || '',
    });
    setIsDialogOpen(true);
  };

  const filteredUsers = allUsers.filter(u =>
    !userSearch ||
    u.full_name?.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email?.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.username?.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.grade?.toLowerCase().includes(userSearch.toLowerCase())
  );

  if (!user || (user.role !== 'admin' && user.email !== ADMIN_EMAIL)) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: '#080d1a' }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-md">
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <AlertCircle className="w-10 h-10 text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">Access Denied</h2>
          <p className="text-slate-400">Only the admin can access this panel.</p>
        </motion.div>
      </div>
    );
  }

  const tabs = [
    { id: 'videos', label: 'Videos', icon: Video, count: videos.length },
    { id: 'users', label: 'Users', icon: Users, count: allUsers.length },
  ];

  return (
    <div className="min-h-screen" style={{ background: '#080d1a' }}>
      {/* Header */}
      <div className="border-b" style={{ background: 'rgba(15,23,42,0.9)', borderColor: 'rgba(255,255,255,0.08)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'linear-gradient(135deg,#7c3aed,#2563eb)' }}>
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">Admin Panel</h1>
                <p className="text-xs text-slate-500">{videos.length} videos · {allUsers.length} users</p>
              </div>
            </div>
            {activeTab === 'videos' && (
              <Button
                onClick={() => { resetForm(); setIsDialogOpen(true); }}
                className="text-sm"
                style={{ background: 'linear-gradient(135deg,#7c3aed,#2563eb)' }}
                size="sm"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                <span className="hidden sm:inline">Upload Video</span>
                <span className="sm:hidden">Upload</span>
              </Button>
            )}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mt-4">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'text-white'
                    : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                }`}
                style={activeTab === tab.id ? { background: 'rgba(124,58,237,0.25)', border: '1px solid rgba(124,58,237,0.4)' } : {}}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                <span className="text-xs px-1.5 py-0.5 rounded-md" style={{ background: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Stats */}
        <AdminStats videos={videos} users={allUsers} />

        {/* Videos Tab */}
        {activeTab === 'videos' && (
          <div className="rounded-2xl border overflow-hidden" style={{ background: 'rgba(15,23,42,0.6)', borderColor: 'rgba(255,255,255,0.08)' }}>
            <div className="px-4 sm:px-6 py-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
              <h2 className="font-semibold text-white">All Videos</h2>
            </div>
            {isLoading ? (
              <div className="p-8 text-center text-slate-500">Loading videos...</div>
            ) : videos.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                No videos yet. Click "Upload" to get started.
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                {videos.map((video) => (
                  <div key={video.id} className="flex items-center gap-3 px-4 sm:px-6 py-4 hover:bg-white/3 transition-colors">
                    <div className="w-14 h-10 sm:w-20 sm:h-12 rounded-lg overflow-hidden flex-shrink-0"
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      {video.thumbnail_url ? (
                        <img src={video.thumbnail_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Video className="w-4 h-4 text-slate-600" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2 flex-wrap">
                        <p className="font-medium text-white text-sm truncate max-w-[160px] sm:max-w-xs">{video.title}</p>
                        {video.video_url && <CheckCircle className="w-3.5 h-3.5 text-green-400 flex-shrink-0 mt-0.5" />}
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge variant="secondary" className="text-xs py-0 border-white/10 bg-white/5 text-slate-400">{video.grade}</Badge>
                        <Badge variant="outline" className="text-xs py-0 border-white/10 text-slate-500">{video.tier}</Badge>
                        {video.topic && <span className="text-xs text-slate-600 hidden sm:inline">{video.topic}</span>}
                      </div>
                    </div>
                    <div className="hidden md:flex items-center gap-4 text-xs text-slate-500 flex-shrink-0">
                      <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{video.views || 0}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{video.duration || '--'}</span>
                      <span>{format(new Date(video.created_date), 'MMM d, yy')}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-white hover:bg-white/10" onClick={() => openEditDialog(video)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-500/10" onClick={() => setDeleteConfirm(video)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input
                  placeholder="Search by name, email, username, grade..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="pl-9 bg-transparent border-white/10 text-white placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>
              <div className="flex-shrink-0 text-sm text-slate-500">
                {filteredUsers.length} of {allUsers.length}
              </div>
            </div>

            {/* Security Notice */}
            <div className="flex items-start gap-3 rounded-xl p-3 text-sm"
              style={{ background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)' }}>
              <Shield className="w-4 h-4 text-violet-400 mt-0.5 flex-shrink-0" />
              <p className="text-slate-300 text-xs">
                <strong className="text-violet-300">Admin Only:</strong> User data including banking details is visible only to you. Full account numbers are masked for security.
              </p>
            </div>

            <div className="space-y-2">
              {filteredUsers.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p>No users found</p>
                </div>
              ) : (
                filteredUsers.map(u => <UserCard key={u.email || u.id} user={u} />)
              )}
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="max-w-sm" style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)' }}>
          <DialogHeader>
            <DialogTitle className="text-white">Delete Video?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-400 mb-4">
            Are you sure you want to delete <strong className="text-white">"{deleteConfirm?.title}"</strong>? This cannot be undone.
          </p>
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => setDeleteConfirm(null)} className="border-white/10 text-slate-300 hover:bg-white/5">Cancel</Button>
            <Button variant="destructive" disabled={deleteVideoMutation.isPending}
              onClick={() => deleteVideoMutation.mutate(deleteConfirm.id)}>
              {deleteVideoMutation.isPending ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Upload/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) resetForm(); setIsDialogOpen(open); }}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto" style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)' }}>
          <DialogHeader>
            <DialogTitle className="text-white">{editingVideo ? 'Edit Video' : 'Upload New Video'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label htmlFor="title" className="text-slate-300">Title *</Label>
                <Input id="title" value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., Introduction to Quadratic Equations"
                  className="mt-1.5 bg-transparent border-white/10 text-white placeholder:text-slate-600" />
              </div>
              <div>
                <Label className="text-slate-300">Grade *</Label>
                <Select value={formData.grade} onValueChange={(v) => setFormData(prev => ({ ...prev, grade: v }))}>
                  <SelectTrigger className="mt-1.5 border-white/10 text-white bg-transparent">
                    <SelectValue placeholder="Select grade" />
                  </SelectTrigger>
                  <SelectContent>{grades.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-300">Tier *</Label>
                <Select value={formData.tier} onValueChange={(v) => setFormData(prev => ({ ...prev, tier: v }))}>
                  <SelectTrigger className="mt-1.5 border-white/10 text-white bg-transparent">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>{tiers.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-300">Topic</Label>
                <Select value={formData.topic} onValueChange={(v) => setFormData(prev => ({ ...prev, topic: v }))}>
                  <SelectTrigger className="mt-1.5 border-white/10 text-white bg-transparent">
                    <SelectValue placeholder="Select topic" />
                  </SelectTrigger>
                  <SelectContent>{topics.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
                {formData.topic === 'Other' && (
                  <Input value={formData.customTopic}
                    onChange={(e) => setFormData(prev => ({ ...prev, customTopic: e.target.value }))}
                    placeholder="Enter custom topic" className="mt-2 bg-transparent border-white/10 text-white" />
                )}
              </div>
              <div>
                <Label htmlFor="duration" className="text-slate-300">Duration (e.g. 15:30)</Label>
                <Input id="duration" value={formData.duration}
                  onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
                  placeholder="15:30" className="mt-1.5 bg-transparent border-white/10 text-white" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="description" className="text-slate-300">Description</Label>
                <Textarea id="description" value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="What students will learn in this lesson..."
                  className="mt-1.5 min-h-[80px] bg-transparent border-white/10 text-white placeholder:text-slate-600" />
              </div>

              {/* Video Upload */}
              <div className="sm:col-span-2">
                <Label className="text-slate-300">Video File</Label>
                <div className="mt-1.5 border-2 border-dashed rounded-xl p-5 text-center transition-colors hover:border-violet-500/50"
                  style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
                  {formData.video_url ? (
                    <div className="flex items-center justify-center gap-3">
                      <CheckCircle className="w-5 h-5 text-green-400" />
                      <span className="text-sm text-slate-300">Video uploaded</span>
                      <Button type="button" variant="ghost" size="sm" className="text-slate-400 hover:text-white"
                        onClick={() => setFormData(prev => ({ ...prev, video_url: '' }))}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <input type="file" accept="video/*" className="hidden"
                        onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'video')}
                        disabled={uploading.video} />
                      <Upload className="w-8 h-8 mx-auto text-slate-500 mb-2" />
                      <p className="text-sm text-slate-400">{uploading.video ? 'Uploading...' : 'Click to upload video (max 500MB)'}</p>
                    </label>
                  )}
                </div>
              </div>

              {/* Thumbnail Upload */}
              <div className="sm:col-span-2">
                <Label className="text-slate-300">Thumbnail Image</Label>
                <div className="mt-1.5 border-2 border-dashed rounded-xl p-5 text-center transition-colors hover:border-violet-500/50"
                  style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
                  {formData.thumbnail_url ? (
                    <div className="flex items-center justify-center gap-3">
                      <img src={formData.thumbnail_url} alt="" className="h-14 rounded" />
                      <Button type="button" variant="ghost" size="sm" className="text-slate-400 hover:text-white"
                        onClick={() => setFormData(prev => ({ ...prev, thumbnail_url: '' }))}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <input type="file" accept="image/*" className="hidden"
                        onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'thumbnail')}
                        disabled={uploading.thumbnail} />
                      <ImageIcon className="w-8 h-8 mx-auto text-slate-500 mb-2" />
                      <p className="text-sm text-slate-400">{uploading.thumbnail ? 'Uploading...' : 'Click to upload thumbnail (max 5MB)'}</p>
                    </label>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
              <Button type="button" variant="outline" onClick={resetForm} className="border-white/10 text-slate-300 hover:bg-white/5">Cancel</Button>
              <Button type="submit"
                disabled={createVideoMutation.isPending || updateVideoMutation.isPending || uploading.video || uploading.thumbnail}
                style={{ background: 'linear-gradient(135deg,#7c3aed,#2563eb)' }}>
                <Save className="w-4 h-4 mr-2" />
                {createVideoMutation.isPending || updateVideoMutation.isPending ? 'Saving...' : editingVideo ? 'Update Video' : 'Upload Video'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
