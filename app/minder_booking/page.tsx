"use client";

import { supabase } from "../../utils/supabaseClient";
import { useAuth } from "../../utils/useAuth";
import { 
  Title, Container, Button, Group, Table, Select
} from "@mantine/core";
import { useState, useEffect } from "react";
import { useSearchParams } from 'next/navigation';
import { useRouter } from "next/navigation";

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

interface RetrievedBooking {
    minder_id: string; 
    date: string; 
    time: string;
}

const minder_booking = () => {
    const [Date, setDate] = useState<string | null>(null);
    const [prices, setPrice] = useState<{[key: string]: string}>({});
    const searchParams = useSearchParams();
    const slots1 = ["6am", "7am", "8am", "9am", "10am", "11am", "12pm", "1pm", "2pm", "3pm"];
    const slots2 = ["4pm", "5pm", "6pm", "7pm", "8pm", "9pm", "10pm", "11pm", "12am", "1am"];
    const {user, loading} = useAuth();
    const router = useRouter();

    useEffect(() => {
        const date = searchParams.get('date');
        if (date) {
            setDate(date);
        }
    }, [searchParams]);

    const changePrice = (time: string, value: string) => {
        setPrice((lastPrice) => ({
            ...lastPrice,
            [time]: value
        }));
    };

    const confirmation = async () => {
        if (Date && user) {

            const formattedDate = convertToDateFormat(Date);

            const { data: retrievedBookings, error: fetchError } = await supabase
                .from('bookings')
                .select('minder_id, date, time')
                .eq('minder_id', user.id)
                .eq('date', formattedDate)
                .in('time', Object.keys(prices));

            if (retrievedBookings && retrievedBookings.length > 0) {
                const deletionPromises = retrievedBookings.map((booking: RetrievedBooking) =>
                    supabase.from('bookings').delete().eq('minder_id', booking.minder_id).eq('time', booking.time).eq('date', booking.date)
                );
                try {
                    await Promise.all(deletionPromises);
                } catch (deleteError) {
                    alert(`Error deleting existing bookings: ${deleteError}`);
                    return;
                }
            }

            // Insert new booking entries
            const bookingPromises = Object.entries(prices).map(([time, price]) => {
                if (price !== "---") {
                    return supabase.from('bookings').insert([
                        {
                            minder_id: user.id,
                            date: formattedDate,
                            price: parseInt(price.replace('£', '')), 
                            pet: null,
                            availability: true, 
                            time: time,
                        }
                    ]);
                }
                return null;
            }).filter(Boolean);


            const results = await Promise.all(bookingPromises);
        } else {
            alert("Error: Missing date or user.");
        }

        router.push(`/minder`);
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
            }}>
            <Title order={1} style={{ textAlign: "center" }}>
            📅Schedule prices and availability for {Date || "loading..."}📅
            </Title>
            <Table style={{ marginTop: "15px", width: "100%", marginLeft: "70px", variant: "outline" }}>
                <thead>
                    <tr>
                        <th style={{ textAlign: "center" }}>Time</th>
                        <th style={{ textAlign: "center" }}>Price</th>
                        <th style={{ textAlign: "center" }}>Time</th>
                        <th style={{ textAlign: "center" }}>Price</th>
                    </tr>
                </thead>
                <tbody>
                    {slots1.map((time, i) => (
                        <tr key={time}>
                            {/* first 2 columns*/}
                            <td style={{ textAlign: "center" }}>{time}</td>
                            <td style={{ textAlign: "center" }}>
                                <Select
                                    style={{ width: "100px", margin: "auto" }}
                                    data={['---', '10£', '15£', '20£', '25£']}
                                    value={prices[time] || '---'}
                                    onChange={(value) => changePrice(time, value || '---')}
                                />
                            </td>

                            <td style={{ textAlign: "center" }}>
                                {slots2[i]}
                            </td>
                            <td style={{ textAlign: "center" }}>
                                <Select
                                    style={{ width: "100px", margin: "auto" }}
                                    data={['---', '10£', '15£', '20£', '25£']}
                                    value={prices[slots2[i]] || '---'}
                                    onChange={(value) => changePrice(slots2[i], value || '---')}
                                />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </Table>
            <Group style={{ justifyContent: "center", marginTop: "15px" }}>
                <Button variant="outline" color="orange" onClick={() => router.back()}>Back</Button>
                <Button variant="outline" color="green" onClick={confirmation} disabled={!user || loading}>Confirm</Button>
            </Group>
        </Container>
    );
};

export default minder_booking;
