import { Link } from "react-router-dom";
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
    <div className="max-w-3xl mx-auto p-6 min-h-[70vh]">
      <h1 className="text-2xl font-bold mb-6">Messages</h1>
      {data.conversations.length === 0 ? (
        <Notice title="No messages yet" text="Open an item and message its owner to start a chat." />
      ) : (
        <ul className="bg-white rounded-xl shadow border divide-y">
          {data.conversations.map(({ user, itemName, lastMessage, createdAt }) => (
            <li key={user._id}>
              <Link to={`/chat/${user._id}`} className="flex items-center gap-4 p-4 hover:bg-gray-50">
                <div className="w-12 h-12 shrink-0 bg-teal-500 text-white flex items-center justify-center rounded-full overflow-hidden font-bold">
                  {user.image ? (
                    <img src={user.image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    user.name[0]
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{user.name}</p>
                  {itemName && <p className="text-sm text-gray-500 truncate">{itemName}</p>}
                  <p className="text-sm text-gray-700 truncate">{lastMessage}</p>
                </div>
                <time className="text-xs text-gray-400 shrink-0">{formatMessageTime(createdAt)}</time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Messages;
