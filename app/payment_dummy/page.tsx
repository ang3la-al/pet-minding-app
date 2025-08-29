"use client";

import Layout from "../../components/Layout";
import { Container } from "@mantine/core";
import { useAuth } from "../../utils/useAuth";
import { redirect } from "next/navigation";
import { useEffect } from "react";

// 1) Either inline your Payment UI code directly here
//    OR 2) import a separate PaymentUI component:
import PaymentUI from "../payment_dummy/PaymentUI";

export default function PaymentSystem() {
  const { user, profile, loading } = useAuth();

  // Protect page so only "owner" can access
  useEffect(() => {
    if (!loading && (!user || profile?.user_type !== "owner")) {
      redirect("/" + profile?.user_type); // e.g. "/admin" or "/dashboard"
    }
  }, [user, profile, loading]);

  if (loading || !user || profile?.user_type !== "owner") {
    return <Layout>Loading...</Layout>;
  }

  return (
    <Layout>
      <Container  >
        {/* Render the Payment UI */}
        <PaymentUI />
      </Container>
    </Layout>
  );
}
