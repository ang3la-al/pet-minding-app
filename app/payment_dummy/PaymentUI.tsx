"use client";

import { FormEvent, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import {
  Button,
  Title,
  Text,
  Card,
  TextInput,
  Group,
  Space,
  Modal,
} from "@mantine/core";
import { useSearchParams, useRouter } from "next/navigation";

// Load your publishable key from env
const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""
);

function CheckoutForm({
  clientSecret,
  onPaymentSuccess,
}: {
  clientSecret: string;
  onPaymentSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();

  // Card details state
  const [cardholderName, setCardholderName] = useState("");

  // Toggle billing address fields
  const [showBillingAddress, setShowBillingAddress] = useState(false);

  // Billing address fields (only used if showBillingAddress is true)
  const [country, setCountry] = useState("United Kingdom");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [tin, setTin] = useState(""); // TIN, EIN, or SSN (for USA)
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState("");
  const [phone, setPhone] = useState("");

  // Status state (for error messages)
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    setMessage("");

    const cardNumberElement = elements.getElement(CardNumberElement);
    if (!cardNumberElement) {
      setMessage("Card element not found");
      setProcessing(false);
      return;
    }

    // Build billing details; include address if toggled on
    const billingDetails: any = {
      name: cardholderName,
    };
    if (showBillingAddress) {
      billingDetails.address = {
        line1: addressLine1,
        line2: addressLine2,
        city: city,
        postal_code: postcode,
        country: country === "United Kingdom" ? "GB" : country,
      };
      billingDetails.phone = phone;
      billingDetails.email = ""; // Optionally add email if needed
    }

    // Confirm the PaymentIntent on the client using the client secret
    const { paymentIntent, error } = await stripe.confirmCardPayment(
      clientSecret,
      {
        payment_method: {
          card: cardNumberElement,
          billing_details: billingDetails,
        },
      }
    );

    if (error) {
      setMessage(error.message || "Something went wrong");
    } else if (paymentIntent && paymentIntent.status === "succeeded") {
      // Instead of displaying a message at the bottom, invoke the callback to show the popup
      onPaymentSuccess();
    }
    setProcessing(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space h="md" />
      <Text fw={500}>Card number</Text>
      <CardNumberElement
        options={{
          placeholder: "1234 1234 1234 1234",
          style: {
            base: {
              fontSize: "16px",
              color: "#424770",
              "::placeholder": { color: "#aab7c4" },
            },
            invalid: { color: "#9e2146" },
          },
        }}
      />
      <Space h="md" />

      <Text fw={500}>Expiration date (MM / YY)</Text>
      <CardExpiryElement
        options={{
          placeholder: "MM / YY",
          style: {
            base: {
              fontSize: "16px",
              color: "#424770",
              "::placeholder": { color: "#aab7c4" },
            },
            invalid: { color: "#9e2146" },
          },
        }}
      />
      <Space h="md" />

      <Text fw={500}>Security code</Text>
      <CardCvcElement
        options={{
          placeholder: "CVC",
          style: {
            base: {
              fontSize: "16px",
              color: "#424770",
              "::placeholder": { color: "#aab7c4" },
            },
            invalid: { color: "#9e2146" },
          },
        }}
      />
      <Space h="md" />

      <Text fw={500}>Name on card</Text>
      <TextInput
        placeholder="e.g. John Doe"
        value={cardholderName}
        onChange={(e) => setCardholderName(e.target.value)}
      />

      <Space h="md" />
      <Button
        variant="outline"
        onClick={() => setShowBillingAddress((prev) => !prev)}
      >
        {showBillingAddress ? "Hide Billing Address" : "Add Billing Address"}
      </Button>

      {showBillingAddress && (
        <>
          <Space h="md" />
          <TextInput
            label="Country/Region"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          />
          <Group grow mt="md">
            <TextInput
              label="First name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <TextInput
              label="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </Group>
          <TextInput
            label="Address line 1"
            placeholder="e.g. 1 Westfield Way"
            value={addressLine1}
            onChange={(e) => setAddressLine1(e.target.value)}
          />
          <TextInput
            label="Apartment, suite, etc. (optional)"
            placeholder="e.g. Apt 2B"
            value={addressLine2}
            onChange={(e) => setAddressLine2(e.target.value)}
            mt="md"
          />
          <Group grow mt="md">
            <TextInput
              label="City"
              placeholder="e.g. London"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <TextInput
              label="Postcode"
              placeholder="e.g. E1 4PU"
              value={postcode}
              onChange={(e) => setPostcode(e.target.value)}
            />
          </Group>
          <Space h="md" />
          <TextInput
            label="Phone (optional)"
            placeholder="+44 1234 567890"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </>
      )}

      <Space h="md" />
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
        <Button type="submit" disabled={!stripe || processing}>
          {processing ? "Processing..." : "Pay now"}
        </Button>
      </div>

      {message && (
        <Text
          mt="md"
          color={message.includes("succeeded") ? "green" : "red"}
          style={{ textAlign: "center" }}
        >
          {message}
        </Text>
      )}
    </form>
  );
}

export default function PaymentUI() {
  const searchParams = useSearchParams();
  const totPriceParam = searchParams.get("totPrice");
  const totalPrice = totPriceParam ? parseInt(totPriceParam) : 0;
  const bookingId = searchParams.get("booking_id");

  // Stripe expects the amount in the smallest currency unit (pence) for GBP.
  const amountInPence = totalPrice * 100;

  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [modalOpened, setModalOpened] = useState(false);
  const router = useRouter();

  // Callback function triggered when payment succeeds.
  const handlePaymentSuccess = () => {
    setModalOpened(true);
  };

  // Create a PaymentIntent by calling your API route with the amount in pence
  const createPaymentIntent = async () => {
    try {
      const res = await fetch("/api/stripe/create-payment-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amountInPence, currency: "gbp" }),
      });
      const data = await res.json();
      if (data.clientSecret) {
        setClientSecret(data.clientSecret);
      }
    } catch (err) {
      console.error("Error creating PaymentIntent:", err);
    }
  };

  return (
    <>
      <Card
        shadow="sm"
        p="lg"
        radius="md"
        withBorder
        style={{ maxWidth: 600, margin: "40px auto" }}
      >
        <Title order={2} style={{ textAlign: "center" }}>
          Payment
        </Title>
        <Text style={{ textAlign: "center" }} size="sm" mt="xs" color="dimmed">
          All transactions are secure and encrypted
        </Text>

        {/* Show the payment amount */}
        <Text style={{ textAlign: "center", marginTop: 16, fontWeight: 500 }}>
          Amount to be paid: {totalPrice} GBP
        </Text>

        {!clientSecret ? (
          <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
            <Button onClick={createPaymentIntent}>Initialize Payment</Button>
          </div>
        ) : (
          <Elements stripe={stripePromise}>
            <CheckoutForm clientSecret={clientSecret} onPaymentSuccess={handlePaymentSuccess} />
          </Elements>
        )}
      </Card>

      {/* Popup Modal for successful payment */}
      <Modal
        opened={modalOpened}
        onClose={() => router.push("/owner")}
        title="Payment Successful!"
        centered
        withCloseButton={false}
      >
        <Text align="center" mb="md">
          Your payment was successful.
        </Text>
        <Group grow>
          <Button
            onClick={() => router.push("/owner")}
          >
            Back to Dashboard
          </Button>

          {bookingId && (
            <Button
              onClick={() => router.push(`/review?booking_id=${bookingId}`)}
            >
              Leave a Review
            </Button>
          )}
        </Group>
      </Modal>
    </>
  );
}
