"use client";

import { supabase } from "../../utils/supabaseClient";
import { useAuth } from "../../utils/useAuth";
import { Title, Container, Button, Group, Table, Select, Divider } from "@mantine/core";
import { useState, useEffect } from "react";
import { useSearchParams } from 'next/navigation';
import { useRouter } from "next/navigation";
import Link from "next/link";

const convertToDateFormat = (date: string): string | null => {
    const regex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
    const match = date.match(regex);

    if (match) {
        const day = match[1];
        const month = match[2];
        const year = match[3];

        return `${year}-${month}-${day}`;
    }
    return null;
}

interface Booking {
    minder_id: string;
    date: Date; 
    time: string;
    price: number;
    pet: string;
    booking_id: string;
    availability: boolean;
    owner_id: string;
    accepted: boolean;
    paid: boolean;
}

const minder_booking = () => {
    const [Date, setDate] = useState<string | null>(null);
    const searchParams = useSearchParams();
    const { user, loading } = useAuth();
    const [tickedSlots, setTickedSlots] = useState<{ [key: string]: boolean }>({});
    const [minder_id, setId] = useState<string | null>(null);
    const [typePet, setType] = useState<string | null>('undefined');
    const [bookings, setBookings] = useState<Booking[]>([]);
    const router = useRouter();

    useEffect(() => {
        const date = searchParams.get('date');
        const Minder_id = searchParams.get('minder_id');
        if (date) {
            setDate(date);
        }
        if (Minder_id) {
            setId(Minder_id);
        }
    }, [searchParams]);

    const fetchBookings = async () => {

        const formattedDate = convertToDateFormat(Date || '');
        if (!formattedDate) {
            console.error("Invalid date format:", Date);
            return;
        }


        const { data, error } = await supabase
            .from('bookings')
            .select('*') 
            .eq('minder_id', minder_id)
            .eq('date', formattedDate)
            .eq('availability', true);

        if (error) {
            console.error("Bookings unable to be fetched:", error);
        } else {
            if (data && data.length > 0) {
                setBookings(data as Booking[]);
            } else {
                console.log("There were no bookings found");
            }
        }
    };

    useEffect(() => {
        if (Date && minder_id) {
            fetchBookings();
        }
    }, [Date, minder_id]);

    const ticking = (time: string) => {
        setTickedSlots({});
        setTickedSlots((prevTicked) => ({
            ...prevTicked,
            [time]: true,
        }));
    };    

    const confirmation = async () => {
        if (Date && user) {
            const formattedDate = convertToDateFormat(Date);

            if (typePet === 'undefined') {
                alert("Please select a pet type.");
                return;
            }


            const selectedBookings = Object.keys(tickedSlots).filter((time) => tickedSlots[time]);

            if (selectedBookings.length === 0) {
                alert("Please select at least one time slot to confirm.");
                return;
            }

            const normalizedSelectedBookings = selectedBookings.map((time) => time.trim());

            const bookingsToUpdate = bookings.filter(booking => normalizedSelectedBookings.includes(booking.time));

            const booking_ids_to_update = bookingsToUpdate.map((booking) => booking.booking_id);

            const { error: updateError } = await supabase
                .from('bookings')
                .update({
                    availability: false,
                    pet: typePet,
                    owner_id: user.id  
                })
                .in('booking_id', booking_ids_to_update); 

            if (updateError) {
                alert(`Error updating bookings: ${updateError.message}`);
            } else {
                let tot = 0;
                selectedBookings.forEach((time) => {
                    const booking = bookings.find((i) => i.time == time);
                    if (booking) {
                        tot+= booking.price;
                    }
                });
                router.push(`/owner`);
            }
        }
    };

    return (
        <Container
            style={{
                height: "100vh",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                paddingTop: "20px",
                paddingBottom: "20px",
            }}
        >
            <Title order={1} style={{ textAlign: "center" }}>
                📅 Schedule prices and availability for {Date || "loading..."} 📅
            </Title>

            <div style={{overflowY: "auto", width: "100%", justifyContent: "center",  maxHeight: "60vh", }}>
                <Table style={{ marginTop: "15px", justifyContent: "center"}}>
                    <thead>
                        <tr>
                            <th style={{ textAlign: "center" }}>Time</th>
                            <th style={{ textAlign: "center" }}>Price</th>
                            <th style={{ textAlign: "center" }}>Booking</th>
                        </tr>
                    </thead>
                    <tbody>
                        {bookings.map((booking) => (
                            <tr key={booking.booking_id}>
                                <td style={{ textAlign: "center" }}>{booking.time}</td>
                                <td style={{ textAlign: "center" }}>{`${booking.price}£`}</td>
                                <td style={{ textAlign: "center" }}>
                                    <input
                                        type="checkbox"
                                        checked={tickedSlots[booking.time] || false}
                                        onChange={() => ticking(booking.time)}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            </div>

            <Group style={{marginTop: "15px",justifyContent: "center"}}>
                <Title order={3}>Choose the type of pet you're booking for</Title>
                <Select
                    style={{width: "300px"}}
                    value={typePet}
                    onChange={(value) => setType(value || 'undefined')}
                    data={['undefined', 'small dog', 'large dog', 'cat', 'small rodent', 'large rodent', 'small reptile', 'large reptile', 'small bird', 'large bird', 'exotic pet']}
                />
            </Group>

            <Divider w="100%" my="sm" />

            <Group style={{marginTop: "15px", justifyContent: "center"}}>
                <Link href="/owner" passHref>
                    <Button variant="outline" color="orange" onClick={() => router.back()}>Back</Button>
                </Link>
                <Button onClick={confirmation} disabled={!user || loading}>Confirm</Button>
            </Group>
        </Container>
    );
};

export default minder_booking;
