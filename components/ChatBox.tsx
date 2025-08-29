import React, { useEffect, useRef, useState } from "react";
import ChatInput from "./ChatInput";
import '../style/ChatBox.css'; 
import { supabase } from "../utils/supabaseClient";

interface Message {
  id: string;
  message_text: string;
  created_at: string;
  sender_id: string;
  receiver_id: string;
  sender: string;
  receiver: string;
}

const ChatBox = ({ chatId }: { chatId: string }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loggedInUser, setLoggedInUser] = useState<string | null>(null);
  const [receiverId, setReceiverId] = useState<string | null>(null);

  // Ref for tracking previous messages to avoid scrolling on re-fetch
  const prevMessagesRef = useRef<Message[]>([]);

  // Create a ref to the last message
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Function to format chat messages
  const formatMessages = (chatMessages: any[]) => {
    return chatMessages.map((message) => ({
      ...message,
      sender: message.sender?.username || '', // Extract the username from the array if needed
      receiver: message.receiver?.username || '', // Extract the username from the array if needed
    }));
  };

  const fetchMessages = async () => {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) {
          console.error('Error fetching user:', userError);
          return;
        }
    
        if (user) {
          setLoggedInUser(user.id);
        }
    
        const { data: chatMessages, error: messagesError } = await supabase
          .from('messages')
          .select(`
            id,
            message_text,
            created_at,
            sender_id,
            receiver_id,
            sender:sender_id (username),
            receiver:receiver_id (username)
          `)
          .eq('chat_id', chatId)
          .order('created_at', { ascending: true });
    
        if (messagesError) {
          console.error('Error fetching messages:', messagesError);
        } else {
          // Log the raw chatMessages to see their structure
          //console.log('Raw chatMessages:', chatMessages);

          // Format messages by extracting sender and receiver usernames
          const formattedMessages = formatMessages(chatMessages);

          //console.log('Formatted Messages:', formattedMessages);

          setMessages(formattedMessages);
    
          // Set receiverId from the first message in the chat
          if (chatMessages.length > 0) {
            setReceiverId(chatMessages[0].receiver_id);
          }
        }
      } catch (err) {
        console.error('Unexpected error:', err);
      }
    };

    useEffect(() => {
      //fetchMessages();
      setTimeout(() => {
        fetchMessages();
      }, 1000);
}, [messages]);

  //   useEffect(() => {
  //     fetchMessages();

  // }, [chatId]);

  // useEffect(() => {
  //   // Delay the re-fetch by using a timeout
  //   setTimeout(() => {
  //     fetchMessages(); // Ensure re-fetching after state update
  //   }, 2000); // Delay to ensure the state update is applied before fetching again
  // }, [messages]);

  // Scroll to the bottom if new messages are added
  useEffect(() => {
    if (messages.length > prevMessagesRef.current.length) {
      // If the messages array has grown, it means new messages were added
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    }

    // Update the ref to track the current messages
    prevMessagesRef.current = messages;
  }, [messages]); // This will trigger whenever messages change

  const handleNewMessage = (newMessageText: string) => {
    if (typeof newMessageText !== 'string' || !newMessageText.trim() || !loggedInUser || !receiverId) {
      return; // Don't send empty messages or non-string inputs
    }

    const newMessage = {
      id: Date.now().toString(), // Generate a simple unique ID (you can handle this differently depending on your DB)
      message_text: newMessageText,
      created_at: new Date().toISOString(),
      sender_id: loggedInUser,
      receiver_id: receiverId,
      sender: { username: 'You' },
      receiver: { username: 'Receiver' }, 
    };

  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        {messages?.length > 0 ? (
          <h2>{messages[0]?.receiver || 'Loading...'}</h2>
        ) : (
          <h2>Loading chat...</h2>
        )}
      </div>

      <div className="messages-list">
        {messages.map((message) => {
          if (!message.message_text) return null; // Skip empty messages
          
          const isSender = message.sender_id === loggedInUser;
          const isReceiver = message.receiver_id === loggedInUser;

          return (
            <div key={message.id} className={`message-container ${isSender ? 'sent' : 'received'}`}>
              <div className="message-box">
                <p className={`message-text ${isReceiver ? 'receiver' : ''}`}>
                  <strong>{isSender ? 'You' : message.receiver}</strong>
                </p>
                <p className="message-text">{message.message_text}</p>
                <p className="message-time">
                  {new Date(message.created_at).toLocaleString()}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef}></div>
      </div>
      <ChatInput
        chatId={chatId}
        userId={loggedInUser || ''} // Ensure loggedInUser is not null
        receiverId={receiverId || ''} // Ensure receiverId is not null
        onMessageSent={handleNewMessage}  // Pass the function to handle new messages
      />
    </div>
  );
};

export default ChatBox;