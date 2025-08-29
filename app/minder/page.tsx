"use client";

import Layout from "../../components/Layout";
import { Text, Title, Container, Button, Box, Divider, Table } from "@mantine/core";
import { useAuth } from "../../utils/useAuth";
import { redirect } from "next/navigation";
import {useEffect, useState} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../utils/supabaseClient";

export default function MinderDashboard() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const [loadbooking, setLoadedBookings] = useState<boolean>(true);
  const [bookings, setbooking] = useState<any[]>([]);


  // Redirect if user is not a minder
  useEffect(() => {
    if (!loading && (!user || profile?.user_type !== "minder")) {
      redirect("/" + profile?.user_type); // Redirect to right dashboard
    }
  }, [user, profile, loading]);

  useEffect(() => {
    const fetchBookings = async () => {
      if (user?.id) {
        const { data: bookingData, error: bookingError } = await supabase
          .from("bookings")
          .select("*, profiles!inner(username)")
          .eq("minder_id", user.id) // This is where we ensure user.id is valid
          .eq("availability", false)
          .eq("accepted", false);

        if (bookingError) {
          console.error(bookingError); // Handle error
        } else {
          setbooking(bookingData || []);
        }
      }
      setLoadedBookings(false);
    };
    fetchBookings();
  }, [user]);

  const confirmation = async (bookingID: string) => {
    const {error} = await supabase
    .from('bookings').update({accepted:true}).eq('booking_id', bookingID);
    setbooking((prevBookings) => prevBookings.filter((booking)=> booking.booking_id !== bookingID));
  } 
  
  const declined = async (bookingID: string) => {
    const{error} = await supabase
    .from('bookings').update({ availability: true, owner_id: null }).eq('booking_id', bookingID);
    setbooking((prevBookings) =>
    prevBookings.filter((booking) => booking.booking_id !== bookingID));
  }
  
  if (loading || !user || profile?.user_type !== "minder") {
    return <Layout>Loading...</Layout>; // Show loading state
  }

  return (
    <Layout>
      <Container py={{ base: "xl", md: "3rem" }} size="lg">
        <Title order={1}>Minder Dashboard</Title>
        <Text>Welcome, pet minder! Manage your bookings and connect with pet owners here.</Text>

        <Link href="/chat">
          <Button mt="md">Go to Chat</Button>
        </Link>

        <Divider my="md"/>
        
        {/* Reviews Section */}
        <Title order={2}>My Reviews</Title>
        <br />
        <Text mb="sm">See all the reviews you've received from owners.</Text>
        <Link href="/review/my-reviews">
          <Button>View My Reviews</Button>
        </Link>

        <Divider w="100%" my="sm" />

        <Box mt="md">
          <Link href="/faq" passHref>
            <Button>Click for Frequently Asked Questions</Button>
          </Link>
        </Box>

        <Divider w="100%" my="sm" />


        <Box mt="md">
        <Button onClick={() => router.push(`/minder_datepicker`)}>Schedule your availabilities</Button>
        </Box>

        <Divider w="100%" my="sm" />


        <Box>
          <Title order={3}>Manage bookings</Title>
          <Table>
            <thead>
              <tr>
                <th>Username</th>
                <th>Pet</th>
                <th>Time</th>
                <th>Date</th>
                <th> </th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.booking_id}>
                  <td>{booking.profiles.username}</td>
                  <td>{booking.pet}</td>
                  <td>{booking.time}</td>
                  <td>{booking.date}</td>
                  <td>
                    <Button style={{marginLeft:"8px"}} onClick={() => confirmation(booking.booking_id)}>Accept</Button>
                    <Button onClick={() => declined(booking.booking_id)}>Decline</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Box>
        
      </Container>
    </Layout>
  );
}