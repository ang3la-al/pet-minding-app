"use client";

import { Anchor, Button, Group, Notification, Paper, Select, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import { upperFirst, useToggle } from "@mantine/hooks";
import { DateInput } from "@mantine/dates";
import { useState, useEffect } from "react";
import { supabase } from "../utils/supabaseClient";

type FormValues = {
  email: string;
  username: string;
  password: string;
  full_name: string;
  dob: Date | null;
  phone: string;
  city: string;
  postcode: string;
  user_type: string;
};

export function AuthenticationForm() {
  const [type, toggle] = useToggle<"login" | "register">(["login", "register"]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm<FormValues>({
    initialValues: {
      email: "",
      username: "",
      password: "",
      full_name: "",
      dob: null,
      phone: "",
      city: "",
      postcode: "",
      user_type: "owner",
    },
    validate: validateForm(type),
  });

  // Reset form when toggling between login and register
  useEffect(() => form.reset(), [type]);

  // Handle form submission
  const handleAuth = async (values: FormValues) => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (type === "login") {
        await handleLogin(values);
      } else {
        await handleRegister(values);
      }
    } catch (err: any) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  };

  // Handle login
  const handleLogin = async (values: FormValues) => {
    const { error } = await supabase.auth.signInWithPassword({ email: values.email, password: values.password });
    if (error) throw error;
    setSuccess("Login successful! Redirecting...");
  };

  // Handle registration
  const handleRegister = async (values: FormValues) => {
    if (await checkIfExists("email", values.email)) throw new Error("An account with this email already exists.");
    if (await checkIfExists("username", values.username)) throw new Error("An account with this username already exists.");

    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          username: values.username,
          full_name: values.full_name,
          dob: values.dob?.toISOString().split("T")[0],
          email: values.email,
          phone: values.phone,
          city: values.city,
          postcode: values.postcode,
          user_type: values.user_type,
        },
      },
    });
    if (error) throw error;
    setSuccess("Registration successful! Please check your email to verify your account.");
  };

  // Check if email or username already exists
  const checkIfExists = async (field: "email" | "username", value: string) => {
    const { data, error } = await supabase.from("profiles").select(field).eq(field, value).single();
    if (error && error.code !== "PGRST116") throw error;
    return !!data;
  };

  // Handle errors
  const handleError = (err: any) => {
    console.error("Authentication error:", err);
    setError(err.message === "Invalid login credentials" ? "Invalid email or password." : err.message || "An error occurred. Please try again.");
  };

  // Clear notifications after 5 seconds
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError(null);
        setSuccess(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, success]);

  return (
    <Paper p="xl">
      {error && <Notification color="red" onClose={() => setError(null)}>{error}</Notification>}
      {success && <Notification color="green" onClose={() => setSuccess(null)}>{success}</Notification>}

      <form onSubmit={form.onSubmit(handleAuth)}>
        <FormFields type={type} form={form} />

        <Group justify="space-between" mt="xl">
          <Anchor component="button" type="button" c="dimmed" onClick={() => toggle()} size="xs">
            {type === "register" ? "Already have an account? Login" : "Don't have an account? Register"}
          </Anchor>
          <Button type="submit" loading={loading}>{upperFirst(type)}</Button>
        </Group>
      </form>
    </Paper>
  );
}

// Form fields component
const FormFields = ({ type, form }: { type: "login" | "register"; form: any }) => (
  <>
    <TextInput label="Email" placeholder="Your email" {...form.getInputProps("email")} required mt="md" />
    <TextInput label="Password" type="password" placeholder="Your password" {...form.getInputProps("password")} required mt="md" />

    {type === "register" && (
      <>
        <TextInput label="Username" placeholder="Your username" {...form.getInputProps("username")} required mt="md" />
        <TextInput label="Full name" placeholder="Your full name" {...form.getInputProps("full_name")} required mt="md" />
        <DateInput label="Date of birth" placeholder="Select your date of birth" valueFormat="DD MMM YYYY" {...form.getInputProps("dob")} required mt="md" />
        <TextInput label="Phone number" placeholder="Your phone number" {...form.getInputProps("phone")} required mt="md" />
        <TextInput label="City" placeholder="Your city" {...form.getInputProps("city")} required mt="md" />
        <TextInput label="Postcode" placeholder="Your postcode" {...form.getInputProps("postcode")} required mt="md" />
        <Select
          label="User type"
          placeholder="Select your user type"
          data={[
            { value: "owner", label: "Owner" },
            { value: "minder", label: "Minder" },
          ]}
          {...form.getInputProps("user_type")}
          required
          mt="md"
        />
      </>
    )}
  </>
);

// Validation logic
const validateForm = (type: "login" | "register") => (values: FormValues) => {
  const errors: Partial<Record<keyof FormValues, string>> = {};

  // Common validations for both login and register
  if (!/^\S+@\S+$/.test(values.email)) errors.email = "Invalid email";
  if (values.password.length < 6) errors.password = "Password must be at least 6 characters";

  // Additional validations for register
  if (type === "register") {
    if (values.username.length < 4) errors.username = "Username must be at least 4 characters";
    if (!values.full_name) errors.full_name = "Full name is required";
    if (!values.dob) errors.dob = "Date of birth is required";
    if (!/^[0-9]{10,15}$/.test(values.phone)) errors.phone = "Invalid phone number";
    if (!values.city) errors.city = "City is required";
    if (!values.postcode) errors.postcode = "Postcode is required";
  }

  return errors;
};