import { Link } from "react-router-dom";
import Avatar from "../components/Avatar";
import Loading from "../components/Loading";
import Notice from "../components/Notice";
import { useFetch } from "../hooks/useFetch";
import { useSocketEvent } from "../hooks/useSocketEvent";
import { formatMessageTime } from "../utils/format";

const Messages = () => {
  const { data, error, loading, reload } = useFetch("/api/messages/conversations");
  useSocketEvent("receiveMessage", reload);

  if (loading) return <Loading />;
  if (!data) return <Notice title={error} action="Try again" onAction={reload} />;
  return (
    <div className="mx-auto min-h-[70vh] max-w-3xl px-4 py-10 sm:py-14">
      <h1 className="page-title mb-8">Messages</h1>
      {data.conversations.length === 0 ? (
        <Notice title="No messages yet" text="Open an item and message its owner to start a chat." />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {data.conversations.map(({ user, itemName, lastMessage, createdAt }) => (
            <li key={user._id}>
              <Link to={`/chat/${user._id}`} className="flex items-center gap-4 p-4 transition-colors hover:bg-canvas sm:px-6">
                <Avatar user={user} className="h-12 w-12" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{user.name}</p>
                  {itemName && <p className="truncate text-sm text-muted">{itemName}</p>}
                  <p className="mt-0.5 truncate text-sm">{lastMessage}</p>
                </div>
                <time className="shrink-0 self-start pt-1 text-xs text-muted">{formatMessageTime(createdAt)}</time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Messages;
