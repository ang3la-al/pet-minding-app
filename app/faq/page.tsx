"use client";

import { Button, Title, Accordion, Text, Container, Box, TextInput, Highlight } from "@mantine/core";
import Layout from "../../components/Layout";
import Link from "next/link";
import { useState } from "react";

const faqItems = [
  {
    id: "question-1",
    question: "How do I reset my password?",
    answer: "You can reset your password by going to the login page and clicking on 'Forgot Password'. Follow the instructions sent to your email."
  },
  {
    id: "question-2",
    question: "How do I change my account type (pet minder/owner)?",
    answer: "At the top right of the page, click your profile and go to 'Account Settings'. Then click 'Edit Profile' and find 'User Type' and click from the drop down options."
  },
  {
    id: "question-3",
    question: "Where can I contact support?",
    answer: "Our support team is available 24/7 at support@example.com or through the contact form on our website."
  },
  {
    id: "question-4",
    question: "How can I delete my account?",
    answer: "At the top right of the page, click your profile and go to 'Account Settings'. There will be a 'Delete Account' button at the bottom of the page."
  },
];

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeAccordionItem, setActiveAccordionItem] = useState<string | null>(null);

  const filteredItems = faqItems.filter(item => 
    item.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
    item.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const highlightText = (text: string) => (
    <Highlight highlight={searchQuery} highlightStyles={{ 
      backgroundColor: 'yellow', 
      fontWeight: 'bold',
      padding: '0.1rem' 
    }}>
      {text}
    </Highlight>
  );

  return (
    <Layout>
      <Container size="md" py="xl">
        <Title order={1} mb="xl" ta="center">
          Frequently Asked Questions
        </Title>
        
        <TextInput
          placeholder="Search FAQs..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.currentTarget.value);
            // Automatically open the first matching accordion item
            if (e.currentTarget.value && filteredItems.length > 0) {
              setActiveAccordionItem(filteredItems[0].id);
            }
          }}
          mb="xl"
        />
        
        <Accordion value={activeAccordionItem} onChange={setActiveAccordionItem}>
          {filteredItems.length > 0 ? (
            filteredItems.map((item) => (
              <Accordion.Item key={item.id} value={item.id}>
                <Accordion.Control>
                  {highlightText(item.question)}
                </Accordion.Control>
                <Accordion.Panel>
                  {highlightText(item.answer)}
                </Accordion.Panel>
              </Accordion.Item>
            ))
          ) : (
            <Text ta="center" c="dimmed" py="md">
              No results found for "{searchQuery}"
            </Text>
          )}
        </Accordion>

        <Box mt="md">
          <Link href="/" passHref>
            <Button>Back to Home</Button>
          </Link>
        </Box>
      </Container>
    </Layout>
  );
}