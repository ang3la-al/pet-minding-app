"use client";

import { DatePicker } from '@mantine/dates';
import { 
  Title, Container, Button, Group, 
} from "@mantine/core";
import { useState } from "react";
import { Router } from 'next/router';
import { useRouter } from 'next/navigation';

const minder_datepicker = () => {
    const [value, setDate] = useState<Date | null>(null);
    const router = useRouter();
    const handleDateChange = (value: Date | null) => {
      setDate(value);
    const router = useRouter();
    };

const Confirmation = () => {
  if (value) {
    const passedDate = value.toLocaleDateString('en-GB')
    router.push(`/minder_booking?date=${passedDate}`);
  }
  else {
    alert("Choosing a date is mandatory")
  }
}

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

        <Title order={2} style={{textAlign: "center"}}>
          📅Select a day to schedule it📅
        </Title>

        {/* Date Picker Calendar */}
        <div style={{justifyContent: "center", display: "flex"}}>
        <DatePicker
          value={value}
          onChange={handleDateChange}
          size="lg"
          style={{marginBottom: "20px", width: "100%"}}/>
        </div>

        <Group style={{marginTop: "20px", justifyContent: "center"}}>
          <Button variant="outline" style={{marginRight: "13px"}} onClick={() => router.back()}>Back</Button>
          <Button onClick={Confirmation}>Confirm</Button>
        </Group>
      </Container>
    );
};

export default minder_datepicker;
