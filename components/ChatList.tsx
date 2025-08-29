import React, { useEffect, useState } from "react";
import '../style/ChatList.css'; // Import the CSS file
import { supabase } from "../utils/supabaseClient";
import { useRouter } from 'next/navigation';


const ChatList = ({ userId, onSelectChat }: { userId: string; onSelectChat: (chatId: string) => void }) => {
  const [chats, setChats] = useState<{ id: string; name: string }[]>([]);
  const [detailedChats, setDetailedChats] = useState<any[]>([]);

  useEffect(() => {
    const fetchChats = async () => {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();

        if (userError) {
          console.error('❌ Error fetching user:', userError);
          return;
        }

        if (!user) {
          console.error('⚠️ No user logged in.');
          return;
        }

        // Fetch messages to get the last message per chat
        const { data: joinedMessages, error: joinedError } = await supabase
          .from('messages')
          .select(`
            chat_id,
            sender_id,
            receiver_id,
            message_text,
            created_at,
            sender:sender_id (username),
            receiver:receiver_id (username)
          `)
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
          .order('created_at', { ascending: false });

        if (joinedError) {
          console.error('❌ Error fetching messages:', joinedError);
        } else {
          //console.log('✅ Joined messages:', joinedMessages);

          // Group by chat_id and take the last message
          const grouped: { [key: string]: any } = {};

          joinedMessages.forEach((msg) => {
            const chatId = msg.chat_id;
            if (!grouped[chatId] || new Date(msg.created_at) > new Date(grouped[chatId].created_at)) {
              grouped[chatId] = msg;
            }
          });

          const result = Object.values(grouped);
          setDetailedChats(result);
        }

      } catch (err) {
        console.error('❌ Unexpected error:', err);
      }
    };

    fetchChats();
  }, [userId]);

  return (
    <div className="chat-list-container">
      {detailedChats.length === 0 ? (
        <p className="no-chats-message">No chats yet.</p>
      ) : (
        <ul className="chat-list">
          {detailedChats.map((chat) => (
            <li
              key={chat.chat_id}
              className="chat-item"
              onClick={() => onSelectChat(chat.chat_id)} // Open ChatBox
            >
              <p>
                <span className="message-gray-label">Chat with: </span>
                <strong>{chat.receiver?.username || 'Unknown'}</strong>
              </p>
              <p>
                <span className="message-gray-label">Last message: </span>
                <span>{chat.message_text || 'No message'}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ChatList;