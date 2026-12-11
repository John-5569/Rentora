import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Send } from 'lucide-react';
import { socialService } from '../services/socialService.js';
import { useAuth } from '../hooks/useAuth.js';
import { useWishlist } from '../context/WishlistContext.jsx';
import { formatDateTime } from '../utils/format.js';
import { getErrorMessage } from '../utils/errors.js';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';

export default function Messages() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const wishlist = useWishlist();
  const userId = String(user?.id || user?._id);

  const [conversations, setConversations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const loadConversations = async () => {
    try {
      const list = await socialService.conversations();
      setConversations(list);
      if (!conversationId && list.length > 0) {
        navigate(`/messages/${list[0].id}`, { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!conversationId) return;
    let active = true;
    setLoadingThread(true);
    socialService
      .conversationMessages(conversationId)
      .then((res) => {
        if (!active) return;
        setActiveConv(res.conversation);
        setMessages(res.messages);
        wishlist?.refreshNotifications();
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoadingThread(false));
    return () => {
      active = false;
    };
  }, [conversationId]);

  const handleSend = async (event) => {
    event.preventDefault();
    if (!body.trim() || !conversationId) return;
    setError('');
    try {
      const sent = await socialService.sendMessage(conversationId, body.trim());
      setMessages((prev) => [...prev, sent]);
      setBody('');
      loadConversations();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const getOtherParticipant = (conv) =>
    (conv.participants || []).find((p) => String(p.id || p._id) !== userId) || {};

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Messages</h1>
      {error && <div className="mt-4"><Alert>{error}</Alert></div>}

      <div className="mt-6 grid min-h-[520px] overflow-hidden rounded-xl border border-line md:grid-cols-[300px_1fr]">
        <aside className="border-b border-line bg-mist/40 md:border-b-0 md:border-r">
          {loadingList ? (
            <Spinner label="Loading chats" />
          ) : conversations.length === 0 ? (
            <p className="p-5 text-sm text-stone">No conversations yet. Message an owner from any product page.</p>
          ) : (
            <div className="divide-y divide-line">
              {conversations.map((conv) => {
                const other = getOtherParticipant(conv);
                const active = conv.id === conversationId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => navigate(`/messages/${conv.id}`)}
                    className={`w-full p-4 text-left transition-colors ${active ? 'bg-cobalt-soft/40' : 'hover:bg-white'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{other.name || 'User'}</span>
                      {conv.unreadCount > 0 && (
                        <span className="rounded-full bg-cobalt px-2 py-0.5 text-[10px] font-bold text-white">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    {conv.product?.title && <p className="mt-0.5 text-xs text-cobalt">{conv.product.title}</p>}
                    <p className="mt-1 line-clamp-1 text-xs text-stone">{conv.lastMessage || 'Start conversation'}</p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <section className="flex flex-col bg-white">
          {!conversationId ? (
            <div className="flex flex-1 items-center justify-center p-8 text-sm text-stone">
              Select a conversation to view messages.
            </div>
          ) : loadingThread ? (
            <Spinner label="Loading messages" />
          ) : (
            <>
              <div className="border-b border-line px-5 py-3">
                <p className="font-semibold">{getOtherParticipant(activeConv || {}).name || 'Conversation'}</p>
                {activeConv?.product?.title && <p className="text-xs text-stone">About: {activeConv.product.title}</p>}
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {messages.length === 0 && <p className="text-sm text-stone">No messages yet. Say hello!</p>}
                {messages.map((msg) => {
                  const mine = String(msg.sender?.id || msg.sender?._id) === userId;
                  return (
                    <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-md rounded-2xl px-4 py-2.5 text-sm ${mine ? 'bg-cobalt text-white' : 'bg-mist text-ink'}`}>
                        <p>{msg.body}</p>
                        <p className={`mt-1 text-[10px] ${mine ? 'text-white/75' : 'text-stone'}`}>
                          {formatDateTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={handleSend} className="flex gap-2 border-t border-line p-4">
                <input
                  type="text"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a message..."
                  className="input flex-1"
                />
                <button type="submit" disabled={!body.trim()} className="btn-primary">
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
