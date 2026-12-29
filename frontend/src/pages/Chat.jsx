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
    <div className="bg-canvas sm:py-6">
      <div className="mx-auto flex h-[calc(100dvh-72px)] max-w-4xl flex-col overflow-hidden border-line bg-white sm:h-[calc(100dvh-120px)] sm:min-h-[28rem] sm:rounded-2xl sm:border">
        <div className="flex items-center gap-3 border-b border-line p-3 sm:px-5 sm:py-4">
          <button
            onClick={() => navigate(-1)}
            aria-label="Back"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-canvas"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          {item?.image && <img src={item.image} alt="" className="h-12 w-12 rounded-xl object-cover" />}
          <div className="min-w-0">
            <h1 className="truncate">{data.otherUser.name}</h1>
            {item && <p className="truncate text-sm text-muted">{item.itemName}</p>}
          </div>
        </div>

        <div ref={listRef} className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-4 sm:p-6">
          {hasMore && (
            <button onClick={loadOlder} className="text-link text-sm">
              Load older messages
            </button>
          )}
          {messages.length === 0 && <p className="m-auto text-muted">Say hello to {data.otherUser.name}</p>}
          {messages.map((message) => {
            const isMine = message.sender === user._id;
            return (
              <div key={message._id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 sm:max-w-md ${isMine ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md bg-canvas"}`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  <time className="mt-1 block text-right text-xs opacity-80">{formatMessageTime(message.createdAt)}</time>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSendMessage} className="flex gap-2 border-t border-line p-3 sm:p-4">
          <input
            value={inputText}
            onChange={(event) => setInputText(event.target.value)}
            maxLength={2000}
            aria-label="Message"
            placeholder="Type a message..."
            className="field min-w-0 flex-1"
          />
          <button
            disabled={sending || !inputText.trim()}
            aria-label="Send"
            className="btn btn-primary px-4"
          >
            <Send className="h-4 w-4" />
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
