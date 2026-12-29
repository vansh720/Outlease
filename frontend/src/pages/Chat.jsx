import { ArrowLeft, Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Loading from "../components/Loading";
import Notice from "../components/Notice";
import { useAppContext } from "../context/useAppContext";
import { useFetch } from "../hooks/useFetch";
import { useSocketEvent } from "../hooks/useSocketEvent";
import api from "../services/api";
import { socket } from "../services/Socket";
import { formatMessageTime } from "../utils/format";

// Joins two lists by message id, oldest first. Ids sort by creation time.
const merge = (a, b) =>
  [...new Map([...a, ...b].map((message) => [message._id, message])).values()].sort((x, y) =>
    x._id < y._id ? -1 : 1,
  );

const Conversation = ({ otherUserId }) => {
  const { user } = useAppContext();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const itemId = params.get("item");
  const { data, error, loading, reload } = useFetch(`/api/messages/${otherUserId}`);
  const { data: itemData } = useFetch(itemId ? `/api/items/${itemId}` : null);

  // Older pages and live messages, kept apart from the page that useFetch refreshes
  const [extra, setExtra] = useState([]);
  const [olderHasMore, setOlderHasMore] = useState(null);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  const messages = merge(data?.messages ?? [], extra);
  const hasMore = olderHasMore ?? data?.hasMore;
  const lastId = messages.at(-1)?._id;
  const item = itemData?.item ?? messages.findLast((message) => message.item)?.item;

  useSocketEvent(
    "receiveMessage",
    useCallback(
      (message) => {
        if ([message.sender, message.receiver].includes(otherUserId)) {
          setExtra((current) => merge(current, [message]));
        }
      },
      [otherUserId],
    ),
  );
  // Messages sent while the connection was down are fetched when it comes back
  useSocketEvent("connect", reload);

  // Follow new messages; loading older ones leaves lastId, and so the view, alone
  useEffect(() => {
    listRef.current?.scrollTo(0, listRef.current.scrollHeight);
  }, [lastId]);

  const loadOlder = async () => {
    try {
      const response = await api.get(`/api/messages/${otherUserId}?before=${messages[0]._id}`);
      setExtra((current) => merge(current, response.data.messages));
      setOlderHasMore(response.data.hasMore);
    } catch (requestError) {
      toast.error(requestError.message);
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    const text = inputText.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const reply = await socket
        .timeout(8000)
        .emitWithAck("sendMessage", { receiver: otherUserId, text, item: itemId ?? undefined });
      if (reply.success) setInputText("");
      else toast.error(reply.message);
    } catch {
      toast.error("Message was not sent. Check your connection");
    } finally {
      setSending(false);
    }
  };

  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="All messages" onAction={() => navigate("/messages")} />;

  return (
    <div className="bg-gray-50 min-h-[calc(100vh-64px)] py-6">
      <div className="max-w-4xl mx-auto px-4 h-[80vh] flex flex-col">
        <div className="bg-white rounded-t-2xl border p-4 flex items-center gap-4 shadow-sm">
          <button onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </button>
          {item?.image && <img src={item.image} alt="" className="w-12 h-12 rounded-full object-cover" />}
          <div className="min-w-0">
            <h1 className="font-bold truncate">{data.otherUser.name}</h1>
            {item && <p className="text-xs text-gray-500 truncate">{item.itemName}</p>}
          </div>
        </div>

        <div ref={listRef} className="flex-1 bg-white border-x p-4 overflow-y-auto flex flex-col gap-3">
          {hasMore && (
            <button onClick={loadOlder} className="text-sm text-teal-600 font-semibold hover:underline">
              Load older messages
            </button>
          )}
          {messages.length === 0 && <p className="m-auto text-gray-400">Say hello to {data.otherUser.name}</p>}
          {messages.map((message) => {
            const isMine = message.sender === user._id;
            return (
              <div key={message._id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`px-4 py-2 rounded-xl max-w-[80%] sm:max-w-md ${isMine ? "bg-teal-600 text-white" : "bg-gray-200"}`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  <time className="text-xs opacity-70 block text-right">{formatMessageTime(message.createdAt)}</time>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSendMessage} className="bg-white border rounded-b-2xl p-3 flex gap-2">
          <input
            value={inputText}
            onChange={(event) => setInputText(event.target.value)}
            maxLength={2000}
            aria-label="Message"
            placeholder="Type a message..."
            className="flex-1 min-w-0 border rounded px-3 py-2"
          />
          <button
            disabled={sending || !inputText.trim()}
            aria-label="Send"
            className="bg-teal-600 text-white px-4 rounded disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

// The key gives every conversation its own state
const Chat = () => {
  const { otherUserId } = useParams();
  return <Conversation key={otherUserId} otherUserId={otherUserId} />;
};

export default Chat;
