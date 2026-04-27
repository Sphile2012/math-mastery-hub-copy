import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { MessageCircle, Send, Search, ArrowLeft, Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function Messages() {
  const { user, isLoadingAuth, navigateToLogin } = useAuth();
  const [selectedUser, setSelectedUser] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedUser]);

  const { data: allUsers = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list(),
    enabled: !!user,
  });

  const { data: messages = [], isLoading: messagesLoading } = useQuery({
    queryKey: ['messages', user?.email],
    queryFn: () => base44.entities.Message.filter({
      $or: [
        { sender_email: user?.email },
        { recipient_email: user?.email }
      ]
    }),
    enabled: !!user?.email,
    refetchInterval: 10000, // Poll every 10s for new messages
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (messageData) => {
      const threadId = [user.email, selectedUser.email].sort().join('_');
      return base44.entities.Message.create({
        ...messageData,
        thread_id: threadId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      setNewMessage('');
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    },
    onError: () => toast.error('Failed to send message. Try again.'),
  });

  const markAsReadMutation = useMutation({
    mutationFn: (messageId) => base44.entities.Message.update(messageId, { is_read: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['messages'] }),
  });

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser || sendMessageMutation.isPending) return;

    sendMessageMutation.mutate({
      sender_email: user.email,
      sender_name: user.full_name,
      recipient_email: selectedUser.email,
      recipient_name: selectedUser.full_name,
      content: newMessage.trim(),
    });
  };

  // Keyboard shortcut: Ctrl+Enter to send
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      handleSendMessage(e);
    }
  };

  // Build conversation list
  const conversations = allUsers
    .filter(u => u.email !== user?.email)
    .map(otherUser => {
      const threadMessages = messages.filter(m =>
        (m.sender_email === user?.email && m.recipient_email === otherUser.email) ||
        (m.sender_email === otherUser.email && m.recipient_email === user?.email)
      );
      const lastMessage = threadMessages.sort((a, b) =>
        new Date(b.created_date) - new Date(a.created_date)
      )[0];
      const unreadCount = threadMessages.filter(m =>
        m.recipient_email === user?.email && !m.is_read
      ).length;

      return { user: otherUser, lastMessage, unreadCount, messages: threadMessages };
    })
    .filter(conv =>
      !searchQuery ||
      conv.user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.user.username?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (!a.lastMessage) return 1;
      if (!b.lastMessage) return -1;
      return new Date(b.lastMessage.created_date) - new Date(a.lastMessage.created_date);
    });

  const selectedConversation = selectedUser
    ? conversations.find(c => c.user.email === selectedUser.email)
    : null;

  // Mark messages as read when conversation opens
  useEffect(() => {
    if (selectedConversation) {
      selectedConversation.messages
        .filter(m => m.recipient_email === user?.email && !m.is_read)
        .forEach(m => markAsReadMutation.mutate(m.id));
    }
  }, [selectedConversation?.messages?.length, selectedUser?.email]);

  // Loading state — don't flash sign-in button while auth loads
  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#080d1a' }}>
        <div className="flex items-center gap-3 text-slate-400">
          <div className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          Loading...
        </div>
      </div>
    );
  }

  // Not signed in
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: '#080d1a' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-sm"
        >
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5"
            style={{ background: 'linear-gradient(135deg,#7c3aed,#2563eb)' }}>
            <MessageCircle className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Sign In to Chat</h2>
          <p className="text-slate-400 text-sm mb-6">Join the conversation with your classmates and teacher.</p>
          <Button
            onClick={navigateToLogin}
            className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 px-8 h-11 font-semibold"
          >
            Sign In to Message
          </Button>
        </motion.div>
      </div>
    );
  }

  const threadMessages = selectedConversation?.messages
    .slice()
    .sort((a, b) => new Date(a.created_date) - new Date(b.created_date)) ?? [];

  return (
    <div className="min-h-screen" style={{ background: '#080d1a' }}>
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="rounded-2xl overflow-hidden border"
          style={{ background: 'rgba(15,23,42,0.95)', borderColor: 'rgba(255,255,255,0.08)', height: '80vh', display: 'flex', flexDirection: 'column' }}>
          <div className="grid md:grid-cols-[300px_1fr] flex-1 min-h-0" style={{ height: '100%' }}>
            
            {/* Conversations List */}
            <div className={`border-r flex flex-col ${selectedUser ? 'hidden md:flex' : 'flex'}`}
              style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
              <div className="p-4 border-b flex-shrink-0" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                <h2 className="text-base font-bold text-white mb-3 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-violet-400" />
                  Messages
                </h2>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 bg-transparent border-white/10 text-white placeholder:text-slate-500 focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 text-sm">
                    <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No conversations yet
                  </div>
                ) : (
                  conversations.map(({ user: otherUser, lastMessage, unreadCount }) => (
                    <button
                      key={otherUser.email}
                      onClick={() => setSelectedUser(otherUser)}
                      className={`w-full p-4 flex items-start gap-3 transition-colors border-b text-left ${
                        selectedUser?.email === otherUser.email
                          ? 'bg-violet-600/20 border-violet-500/20'
                          : 'hover:bg-white/5 border-white/5'
                      }`}
                    >
                      <Avatar className="flex-shrink-0">
                        <AvatarFallback style={{ background: 'linear-gradient(135deg,#7c3aed,#2563eb)', color: 'white', fontSize: '12px', fontWeight: '700' }}>
                          {otherUser.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <p className="font-semibold text-sm text-white truncate">
                            {otherUser.full_name}
                          </p>
                          {unreadCount > 0 && (
                            <Badge className="bg-violet-600 text-white text-xs ml-2 flex-shrink-0">
                              {unreadCount}
                            </Badge>
                          )}
                        </div>
                        {otherUser.username && (
                          <p className="text-xs text-slate-500 mb-0.5">@{otherUser.username}</p>
                        )}
                        {lastMessage ? (
                          <p className="text-xs text-slate-400 truncate">
                            {lastMessage.sender_email === user.email ? 'You: ' : ''}
                            {lastMessage.content}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-600">Start a conversation</p>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Chat Area */}
            <div className={`flex flex-col min-h-0 ${selectedUser ? 'flex' : 'hidden md:flex'}`}>
              {selectedUser ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b flex items-center gap-3 flex-shrink-0"
                    style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSelectedUser(null)}
                      className="md:hidden text-slate-400 hover:text-white hover:bg-white/10 flex-shrink-0"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <Avatar>
                      <AvatarFallback style={{ background: 'linear-gradient(135deg,#7c3aed,#2563eb)', color: 'white', fontWeight: '700' }}>
                        {selectedUser.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white text-sm truncate">{selectedUser.full_name}</p>
                      <p className="text-xs text-slate-500">
                        {selectedUser.username ? `@${selectedUser.username}` : selectedUser.email}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-green-400">
                      <Wifi className="w-3 h-3" />
                      <span className="hidden sm:inline">Connected</span>
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {messagesLoading ? (
                      <div className="flex items-center justify-center h-full text-slate-500 text-sm">
                        Loading messages...
                      </div>
                    ) : threadMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-slate-500 text-sm">
                        <MessageCircle className="w-10 h-10 mb-3 opacity-30" />
                        <p>No messages yet. Say hello! 👋</p>
                      </div>
                    ) : (
                      threadMessages.map((msg) => {
                        const isMe = msg.sender_email === user.email;
                        return (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.15 }}
                            className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                          >
                            {!isMe && (
                              <Avatar className="w-7 h-7 mr-2 mt-1 flex-shrink-0">
                                <AvatarFallback style={{ background: 'linear-gradient(135deg,#7c3aed,#2563eb)', color: 'white', fontSize: '10px', fontWeight: '700' }}>
                                  {selectedUser.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'}
                                </AvatarFallback>
                              </Avatar>
                            )}
                            <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${
                              isMe
                                ? 'rounded-tr-sm'
                                : 'rounded-tl-sm'
                            }`} style={isMe ? {
                              background: 'linear-gradient(135deg,#7c3aed,#6d28d9)',
                              color: 'white',
                            } : {
                              background: 'rgba(255,255,255,0.07)',
                              color: '#e2e8f0',
                              border: '1px solid rgba(255,255,255,0.08)',
                            }}>
                              <p className="text-sm leading-relaxed break-words">{msg.content}</p>
                              <p className={`text-xs mt-1 ${isMe ? 'text-white/60' : 'text-slate-500'}`}>
                                {format(new Date(msg.created_date), 'HH:mm')}
                              </p>
                            </div>
                          </motion.div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Message Input */}
                  <form onSubmit={handleSendMessage}
                    className="p-4 border-t flex-shrink-0"
                    style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}>
                    <div className="flex gap-2 items-end">
                      <Textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Type a message... (Ctrl+Enter to send)"
                        className="resize-none flex-1 bg-transparent border-white/10 text-white placeholder:text-slate-500 focus:border-violet-500 min-h-[42px] max-h-[120px]"
                        rows={1}
                        style={{ fieldSizing: 'content' }}
                      />
                      <Button
                        type="submit"
                        disabled={!newMessage.trim() || sendMessageMutation.isPending}
                        className="flex-shrink-0 h-10 w-10 p-0"
                        style={{ background: 'linear-gradient(135deg,#7c3aed,#2563eb)' }}
                      >
                        {sendMessageMutation.isPending ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center text-slate-500">
                    <MessageCircle className="w-14 h-14 mx-auto mb-3 opacity-20" />
                    <p className="font-medium text-slate-400">Select a conversation</p>
                    <p className="text-sm mt-1 text-slate-600">Pick someone from the list to start chatting</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
