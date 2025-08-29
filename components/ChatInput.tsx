import React, { useState } from 'react';
import '../style/ChatInput.css'; 
import { supabase } from "../utils/supabaseClient";

/*
interface ChatInputProps {
  chatId: string;
  userId: string;
}

const ChatInput: React.FC<ChatInputProps> = ({ chatId, userId }) => {
  const [message, setMessage] = useState('');

  const sendMessage = () => {
    if (message.trim()) {
      console.log('Sending message:', { chatId, userId, text: message });
      setMessage('');
    }
  };

  return (
    <div className="chat-input-container">
      <input
        className="chat-input"
        type="text"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type a message..."
      />
      <button className="send-button" onClick={sendMessage}>
        <img src="send-icon.png" alt="Send" className="send-icon" />
      </button>
    </div>
  );
};

export default ChatInput;
*/

/*
interface ChatInputProps {
  chatId: string;
  userId: string;
  receiverId: string;
  onMessageSent: () => void; 
}
*/
const ChatInput = ({ chatId, userId, receiverId, onMessageSent}: 
  { 
    chatId: string, 
    userId: string, 
    receiverId: string, 
    onMessageSent: (newMessage: any) => void;
  }) => {
  const [messageText, setMessageText] = useState('');

  const handleSendMessage = async () => {
    console.log('Send button clicked'); // This will print to the console when the button is clicked

    // Validate if messageText is a string before calling trim()
    if (typeof messageText === 'string' && !messageText.trim()) {
      return; // Prevent sending empty messages
    }

    const newMessage = {
      chat_id: chatId,
      sender_id: userId,
      receiver_id: receiverId,
      message_text: messageText,
      created_at: new Date().toISOString(),
    };

    // Assuming you save the message to the database
    try {
      const { data, error } = await supabase.from('messages').insert([newMessage]);

      if (error) {
        console.error('❌ Error sending message:', error);
      } else {
        console.log('Message sent successfully', data);
        setMessageText(''); // Clear the input after sending

        // Pass the new message to the parent component to update the messages list
        onMessageSent(newMessage);
      }
    } catch (err) {
      console.error('❌ Unexpected error:', err);
    }
  };

  return (
    <div className="chat-input-container">
      <input
        type="text"
        className="chat-input"
        placeholder="Type a message..."
        value={messageText} // Use messageText here
        onChange={(e) => setMessageText(e.target.value)} // Use setMessageText to update the state
        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
      />
      <button onClick={handleSendMessage} className="send-button">➤</button>
    </div>
  );
};

export default ChatInput;
