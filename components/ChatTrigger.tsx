// utils/ChatTrigger.ts
import { supabase } from "../utils/supabaseClient";

// Main trigger function to start or resume a chat
export const NewChatTrigger = async (
  minderId: string,
  userId: string
): Promise<boolean> => {
  try {
    // Check if a chat already exists
    const { data: chat, error: chatError } = await supabase
      .from('messages')
      .select('chat_id')
      .eq('sender_id', userId)
      .eq('receiver_id', minderId);

    if (chatError) {
      console.error('❌ Error fetching messages:', chatError);
      return false;
    }

    if (chat && chat.length > 0) {
      const chatId = chat[0].chat_id;
      sessionStorage.setItem('chat_id', chatId);
      return true; // Chat exists
    } else {
      //console.log("Chat DOES NOT exist yet.");

      const chatId = await createNewChat();
      if (chatId) {
        //console.log("✅ NEW CHAT ID CREATED:", chatId);
        sessionStorage.setItem('chat_id', chatId);

        await initializeFirstMessage(chatId, userId, minderId);
      }

      return true; // No existing chat but now created
    }
  } catch (err) {
    console.error('❌ Unexpected error:', err);
    return false;
  }
};

// Function to create a new chat and store chat_id in sessionStorage
const createNewChat = async () => {
  try {
    type Chat = {
      chat_id: string;
      created_at: string;
    };
  
    const { data, error }: { data: Chat[] | null; error: any } = await supabase
      .from('chats')
      .insert([{}])
      .select();
  
    if (error) {
      console.error('❌ Error creating new chat:', error);
      return false;
    }
  
    if (data && data.length > 0) {
      const newChatId = data[0].chat_id;
      //console.log("✅ New chat created with ID:", newChatId);
      return newChatId;
    } else {
      console.warn("⚠️ Chat creation returned no data.");
      return false;
    }
  } catch (err) {
    console.error('❌ Unexpected error while creating chat:', err);
    return false;
  }
};

// Function to initialize the first message (even if empty)
const initializeFirstMessage = async (
  chatId: string,
  senderId: string,
  receiverId: string
): Promise<boolean> => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .insert([
        {
          chat_id: chatId,
          sender_id: senderId,
          receiver_id: receiverId,
          message_text: '', // or 'New chat started'
        },
      ]);

    if (error) {
      console.error('❌ Error initializing message:', error);
      return false;
    }

    //console.log('✅ Initial message inserted:', data);
    return true;
  } catch (err) {
    console.error('❌ Unexpected error inserting first message:', err);
    return false;
  }
};
