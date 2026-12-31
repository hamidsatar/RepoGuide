import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Edit2,
  FileCode2,
  FolderGit2,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useRepositories } from '../../hooks/useRepositories';
import { useConversations } from '../../hooks/useConversations';
import { useNotifications } from '../../hooks/useNotifications';
import {
  addMessage,
  createConversation,
  deleteConversationCascade,
  deleteMessage,
  listConversationMessages,
  renameConversation,
  updateMessage,
} from '../../services/conversationService';
import { sanitizeSafeHref, validateRequiredText } from '../../lib/validators';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';
import { LIMITS } from '../../lib/constants';
import { formatDateTime, formatRelativeTime } from '../../utils/formatters';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import type { Conversation, Message, MessageSender } from '../../types';

/**
 * Render message text safely with formatted fenced code blocks (no raw HTML injection).
 */
function FormattedMessageContent({ content }: { content: string }) {
  const parts = content.split(/(```[\s\S]*?```)/g);
  return (
    <div className="space-y-2.5 text-sm leading-relaxed">
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const inner = part.slice(3, -3).replace(/^[a-zA-Z0-9_-]*\n/, '');
          return (
            <pre
              key={idx}
              className="rounded-lg bg-[#090b10] border border-white/[0.08] p-3.5 overflow-x-auto font-mono text-xs text-slate-200 leading-relaxed"
            >
              <code>{inner}</code>
            </pre>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-wrap break-words">
            {part}
          </p>
        );
      })}
    </div>
  );
}

export function ConversationWorkspacePage() {
  const { user } = useAuth();
  const { repositories } = useRepositories();
  const { conversations, loading: convsLoading, reload: reloadConvs } = useConversations();
  const { notify } = useNotifications();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeId = searchParams.get('id') || '';
  const activeConversation =
    conversations.find((c) => c.conversationId === activeId) || conversations[0] || null;

  const activeRepo = activeConversation
    ? repositories.find((r) => r.repositoryId === activeConversation.repositoryId) || null
    : null;

  const [messages, setMessages] = useState<Message[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const [newConvOpen, setNewConvOpen] = useState(false);
  const [newConvRepoId, setNewConvRepoId] = useState(searchParams.get('repo') || '');
  const [newConvTitle, setNewConvTitle] = useState('');
  const [creatingConv, setCreatingConv] = useState(false);

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameTitle, setRenameTitle] = useState('');
  const [renaming, setRenaming] = useState(false);

  const [deleteConvTarget, setDeleteConvTarget] = useState<Conversation | null>(null);
  const [deletingConv, setDeletingConv] = useState(false);

  const [draftContent, setDraftContent] = useState('');
  const [draftSender, setDraftSender] = useState<MessageSender>('user');
  const [draftRefs, setDraftRefs] = useState('');
  const [sending, setSending] = useState(false);

  const [editingMsg, setEditingMsg] = useState<Message | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editRefs, setEditRefs] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    const repoParam = searchParams.get('repo');
    if (repoParam && repositories.some((r) => r.repositoryId === repoParam)) {
      setNewConvRepoId(repoParam);
      setNewConvOpen(true);
    } else if (!newConvRepoId && repositories.length > 0) {
      setNewConvRepoId(repositories[0].repositoryId);
    }
  }, [repositories, searchParams, newConvRepoId]);

  const loadMessages = useCallback(async () => {
    if (!user || !activeConversation) {
      setMessages([]);
      return;
    }
    setMessagesLoading(true);
    try {
      const items = await listConversationMessages(user.uid, activeConversation.conversationId);
      setMessages(items);
    } catch (err) {
      notify('error', 'Could not load conversation', getSafeErrorMessage(err));
    } finally {
      setMessagesLoading(false);
    }
  }, [user, activeConversation, notify]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const handleCreateConversation = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const repo = repositories.find((r) => r.repositoryId === newConvRepoId);
    if (!repo) {
      notify('error', 'Select a repository', 'Add or choose a repository first.');
      return;
    }
    const check = validateRequiredText(newConvTitle, 'Title', LIMITS.TITLE_MAX);
    if (!check.valid) {
      notify('error', 'Invalid title', check.error);
      return;
    }

    setCreatingConv(true);
    try {
      const created = await createConversation(user.uid, repo, newConvTitle);
      setNewConvOpen(false);
      setNewConvTitle('');
      await reloadConvs();
      setSearchParams({ id: created.conversationId });
    } catch (err) {
      notify('error', 'Unable to create conversation', getSafeErrorMessage(err));
    } finally {
      setCreatingConv(false);
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activeConversation) return;

    const check = validateRequiredText(draftContent, 'Message', LIMITS.MESSAGE_CONTENT_MAX);
    if (!check.valid) {
      notify('error', 'Message required', check.error);
      return;
    }

    const refs = draftRefs
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSending(true);
    try {
      await addMessage({
        userId: user.uid,
        conversation: activeConversation,
        content: draftContent,
        sender: draftSender,
        sourceReferences: refs,
      });
      setDraftContent('');
      setDraftRefs('');
      await Promise.all([loadMessages(), reloadConvs()]);
    } catch (err) {
      notify('error', 'Unable to send message', getSafeErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleRename = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activeConversation) return;
    const check = validateRequiredText(renameTitle, 'Title', LIMITS.TITLE_MAX);
    if (!check.valid) {
      notify('error', 'Invalid title', check.error);
      return;
    }
    setRenaming(true);
    try {
      await renameConversation(user.uid, activeConversation.conversationId, renameTitle);
      setRenameOpen(false);
      await reloadConvs();
      notify('success', 'Conversation renamed');
    } catch (err) {
      notify('error', 'Rename failed', getSafeErrorMessage(err));
    } finally {
      setRenaming(false);
    }
  };

  const handleDeleteConversation = async () => {
    if (!user || !deleteConvTarget) return;
    setDeletingConv(true);
    try {
      await deleteConversationCascade(user.uid, deleteConvTarget);
      setDeleteConvTarget(null);
      setSearchParams({});
      await reloadConvs();
      notify('success', 'Conversation deleted');
    } catch (err) {
      notify('error', 'Delete failed', getSafeErrorMessage(err));
    } finally {
      setDeletingConv(false);
    }
  };

  const handleSaveEditMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingMsg) return;
    const check = validateRequiredText(editContent, 'Message', LIMITS.MESSAGE_CONTENT_MAX);
    if (!check.valid) {
      notify('error', 'Invalid message', check.error);
      return;
    }
    setSavingEdit(true);
    try {
      await updateMessage({
        messageId: editingMsg.messageId,
        content: editContent,
        sender: editingMsg.sender,
        sourceReferences: editRefs
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setEditingMsg(null);
      await loadMessages();
      notify('success', 'Message updated');
    } catch (err) {
      notify('error', 'Update failed', getSafeErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteMessage = async (msg: Message) => {
    if (!activeConversation) return;
    try {
      await deleteMessage({ conversation: activeConversation, messageId: msg.messageId });
      await Promise.all([loadMessages(), reloadConvs()]);
      notify('success', 'Message deleted');
    } catch (err) {
      notify('error', 'Delete failed', getSafeErrorMessage(err));
    }
  };

  const buildFileLink = (filePath: string): string | null => {
    if (!activeRepo) return null;
    const safeBase = sanitizeSafeHref(activeRepo.githubUrl);
    if (!safeBase) return null;
    const cleanPath = filePath.replace(/^\/+/, '').split('#')[0];
    return `${safeBase}/blob/${encodeURIComponent(activeRepo.defaultBranch)}/${cleanPath}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">AI Assistant</h1>
          <p className="mt-1 text-sm text-slate-400">
            Ask questions, organize code notes, and link directly to source file paths.
          </p>
        </div>
        <Button
          size="sm"
          disabled={repositories.length === 0}
          onClick={() => setNewConvOpen(true)}
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      {repositories.length === 0 && !convsLoading ? (
        <Card>
          <EmptyState
            icon={FolderGit2}
            title="Add a repository first"
            description="Conversations are connected to your saved repositories so references stay organized."
            action={
              <Link to="/repositories/new">
                <Button size="sm">Add Repository</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5 items-stretch min-h-[600px]">
          {/* Sidebar Threads */}
          <Card className="lg:col-span-4 xl:col-span-3 flex flex-col overflow-hidden">
            <div className="px-4 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">
                Conversations ({conversations.length})
              </span>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.04] max-h-[560px]">
              {conversations.length === 0 ? (
                <p className="px-4 py-10 text-center text-xs text-slate-500">
                  Start a new conversation to capture questions about a repository.
                </p>
              ) : (
                conversations.map((conv) => {
                  const active = activeConversation?.conversationId === conv.conversationId;
                  return (
                    <button
                      key={conv.conversationId}
                      type="button"
                      onClick={() => setSearchParams({ id: conv.conversationId })}
                      className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                        active ? 'bg-white/[0.07]' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <p className={`text-sm font-medium truncate ${active ? 'text-white' : 'text-slate-200'}`}>
                        {conv.title}
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="truncate">{conv.repositoryName}</span>
                        <span className="shrink-0 tabular-nums">{formatRelativeTime(conv.updatedAt)}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </Card>

          {/* Chat Canvas */}
          <Card className="lg:col-span-8 xl:col-span-9 flex flex-col overflow-hidden">
            {!activeConversation ? (
              <div className="flex-1 flex items-center justify-center">
                <EmptyState
                  icon={Sparkles}
                  title="Start a repository conversation"
                  description="Pick an existing thread or create a new one linked to any saved GitHub repository."
                  action={
                    <Button size="sm" onClick={() => setNewConvOpen(true)}>
                      New Chat
                    </Button>
                  }
                />
              </div>
            ) : (
              <>
                <div className="px-5 py-4 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold text-white truncate">
                      {activeConversation.title}
                    </h2>
                    <Link
                      to={`/repositories/${activeConversation.repositoryId}`}
                      className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                    >
                      {activeConversation.repositoryName}
                    </Link>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setRenameTitle(activeConversation.title);
                        setRenameOpen(true);
                      }}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      Rename
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-400 hover:bg-rose-500/10"
                      onClick={() => setDeleteConvTarget(activeConversation)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 p-5 space-y-5 overflow-y-auto max-h-[430px]">
                  <div className="rounded-xl bg-white/[0.025] border border-white/[0.06] px-4 py-3 flex items-start gap-3">
                    <Sparkles className="h-4 w-4 text-violet-400 mt-0.5 shrink-0" />
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Automated assistant replies will activate once repository Q&amp;A is enabled. In the meantime, your saved questions, formatted code snippets, and file links are stored safely in this thread.
                    </p>
                  </div>

                  {messagesLoading ? (
                    <div className="py-10 text-center text-sm text-slate-400">Loading messages...</div>
                  ) : messages.length === 0 ? (
                    <div className="py-12 text-center space-y-1.5">
                      <p className="text-sm font-medium text-slate-200">No messages yet</p>
                      <p className="text-xs text-slate-500">
                        Write a question or paste code wrapped in triple backticks below.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isNote = msg.sender === 'note';
                      return (
                        <div
                          key={msg.messageId}
                          className={`flex ${isNote ? 'justify-start' : 'justify-end'}`}
                        >
                          <div
                            className={`max-w-[88%] rounded-2xl px-4 py-3.5 space-y-2.5 ${
                              isNote
                                ? 'bg-[#161a26] border border-white/[0.08] text-slate-100'
                                : 'bg-blue-600/20 border border-blue-500/25 text-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-4 text-[11px] text-slate-400">
                              <span className="font-medium text-slate-300">
                                {isNote ? 'Code note' : 'You'}
                                <span className="mx-1.5 text-slate-600">·</span>
                                <span className="font-normal text-slate-500 tabular-nums">
                                  {formatDateTime(msg.createdAt)}
                                </span>
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMsg(msg);
                                    setEditContent(msg.content);
                                    setEditRefs((msg.sourceReferences || []).join(', '));
                                  }}
                                  aria-label="Edit message"
                                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                                >
                                  <Edit2 className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteMessage(msg)}
                                  aria-label="Delete message"
                                  className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            <FormattedMessageContent content={msg.content} />

                            {msg.sourceReferences && msg.sourceReferences.length > 0 && (
                              <div className="pt-1 flex flex-wrap gap-x-3 gap-y-1.5">
                                {msg.sourceReferences.map((ref) => {
                                  const href = buildFileLink(ref);
                                  return href ? (
                                    <a
                                      key={ref}
                                      href={href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 font-mono text-xs text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
                                    >
                                      <FileCode2 className="h-3 w-3 shrink-0" />
                                      {ref}
                                    </a>
                                  ) : (
                                    <span
                                      key={ref}
                                      className="inline-flex items-center gap-1 font-mono text-xs text-cyan-300/90"
                                    >
                                      <FileCode2 className="h-3 w-3 shrink-0" />
                                      {ref}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Composer */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-4 border-t border-white/[0.06] bg-[#0e1017] space-y-3"
                >
                  <div className="rounded-xl bg-[#0a0c12] border border-white/[0.09] focus-within:border-blue-500/70 focus-within:ring-2 focus-within:ring-blue-500/15 transition-all p-3 space-y-2.5">
                    <textarea
                      rows={3}
                      value={draftContent}
                      onChange={(e) => setDraftContent(e.target.value)}
                      placeholder="Ask about this repository or add a code note (use ``` for code blocks)..."
                      className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none"
                    />
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-white/[0.05]">
                      <div className="flex flex-1 flex-wrap sm:flex-nowrap items-center gap-2">
                        <div className="w-32 shrink-0">
                          <Select
                            aria-label="Message type"
                            value={draftSender}
                            onChange={(e) => setDraftSender(e.target.value as MessageSender)}
                            options={[
                              { value: 'user', label: 'Question' },
                              { value: 'note', label: 'Code note' },
                            ]}
                            className="h-8.5 text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          value={draftRefs}
                          onChange={(e) => setDraftRefs(e.target.value)}
                          placeholder="File paths (e.g. src/app.ts, package.json)"
                          className="flex-1 min-w-[180px] h-8.5 rounded-lg bg-[#12151f] px-3 text-xs text-slate-200 placeholder:text-slate-500 border border-white/[0.07] focus:outline-none focus:border-blue-500/60"
                        />
                      </div>
                      <Button type="submit" size="sm" loading={sending} className="shrink-0">
                        <Send className="h-3.5 w-3.5" />
                        Send
                      </Button>
                    </div>
                  </div>
                </form>
              </>
            )}
          </Card>
        </div>
      )}

      {/* New Chat Modal */}
      <Modal
        open={newConvOpen}
        onClose={() => setNewConvOpen(false)}
        title="New Conversation"
        description="Choose a repository to attach to this chat."
      >
        <form onSubmit={handleCreateConversation} className="space-y-4">
          <Select
            label="Repository"
            value={newConvRepoId}
            onChange={(e) => setNewConvRepoId(e.target.value)}
            options={repositories.map((r) => ({
              value: r.repositoryId,
              label: `${r.owner} / ${r.name}`,
            }))}
          />
          <Input
            label="Title"
            value={newConvTitle}
            onChange={(e) => setNewConvTitle(e.target.value)}
            placeholder="e.g., How routing and state work"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNewConvOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creatingConv}>
              Create chat
            </Button>
          </div>
        </form>
      </Modal>

      {/* Rename Modal */}
      <Modal open={renameOpen} onClose={() => setRenameOpen(false)} title="Rename Conversation">
        <form onSubmit={handleRename} className="space-y-4">
          <Input
            label="Title"
            value={renameTitle}
            onChange={(e) => setRenameTitle(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRenameOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={renaming}>
              Save
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Message Modal */}
      <Modal open={Boolean(editingMsg)} onClose={() => setEditingMsg(null)} title="Edit Message">
        <form onSubmit={handleSaveEditMessage} className="space-y-4">
          <Textarea
            label="Content"
            rows={4}
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
          />
          <Input
            label="File references (comma-separated)"
            value={editRefs}
            onChange={(e) => setEditRefs(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditingMsg(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingEdit}>
              Save changes
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteConvTarget)}
        title="Delete conversation?"
        description="This permanently removes the conversation and all its messages."
        confirmLabel="Delete"
        loading={deletingConv}
        onConfirm={() => void handleDeleteConversation()}
        onCancel={() => setDeleteConvTarget(null)}
      />
    </div>
  );
}
