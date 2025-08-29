"use client";

import { Container, Grid, Paper, Stack, Title, Text, Divider, Group, Box, Button } from "@mantine/core";
import { useEffect, useState } from "react";
import Layout from "../../components/Layout"; // Assuming Layout component is in the correct path
import ChatList from "../../components/ChatList";
import ChatBox from "../../components/ChatBox";
import Link from "next/link";

const Chat = ({ userId }: { userId: string }) => {
  const [selectedChat, setSelectedChat] = useState<string | null>(null);

  useEffect(() => {
    // Ensure we access sessionStorage only in the client-side environment
    if (typeof window !== 'undefined') {
      // Retrieve chat_id from sessionStorage
      const chatId = sessionStorage.getItem('chat_id');

      if (chatId) {
        console.log('Chat ID:', chatId);
        setSelectedChat(chatId);
        // Clear chat_id from sessionStorage after loading it
        sessionStorage.removeItem('chat_id');
      }
    }
  }, []);
  
  return (
    <Layout>
      <Container py={{ base: "md", md: "1rem" }} size="lg">
      <Stack gap="md" align="center">
        <Group align="center">
          {/* Title */}
          <Title order={1} ta="center" fw={700}>
            TailChat
          </Title>
          {/* Image */}
          <img src="/chat-icon.png" alt="Chat Icon" style={{ width: '40px', height: '40px' }} />
        </Group>
      </Stack>

          <Stack>
            <Divider my="sm" />
            <Grid gutter="md">
              {/* Sidebar with chat list */}
              <Grid.Col span={{ base: 12, md: 4 }}>
                <Paper shadow="sm" pt="xs" pb="xs" p="md" withBorder>
                  <Title order={3} ta="center" fw={700}>
                    Chats
                  </Title>
                  <ChatList userId={userId} onSelectChat={setSelectedChat} />
                </Paper>
              </Grid.Col>

              {/* Chat window */}
              <Grid.Col span={{ base: 12, md: 8 }}>
                <Paper shadow="sm" p="md" withBorder>
                  {selectedChat ? (
                    <ChatBox chatId={selectedChat}/>
                  ) : (
                    <Text ta="center" color="gray">
                      Select a chat to start messaging
                    </Text>
                  )}
                </Paper>
              </Grid.Col>
            </Grid>
          </Stack>

          <Divider w="100%" my="sm" />

          <Box mt="md">
          <Link href="/owner" passHref>
            <Button>Back to dashboard</Button>
          </Link>
          </Box>

      </Container>
    </Layout>
  );
};

export default Chat;
