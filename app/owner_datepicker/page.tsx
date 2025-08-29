"use client";

import { DatePicker } from '@mantine/dates';
import { 
  Title, Container, Button, Group,
} from "@mantine/core";
import { useEffect, useState } from "react";
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';

const minder_datepicker = () => {
    const [value, setaDate] = useState<Date | null>(null);
    const router = useRouter();
    const searchParams = useSearchParams();
    const [minder_id, setminder_id] = useState<string | null>(null);
    const handleDateChange = (value: Date | null) => {
      setaDate(value);  
    };

  useEffect(() => {
    const Minder_id = searchParams.get('minder_id');
    if (Minder_id) {
      setminder_id(Minder_id);
    }
  }, [searchParams]);

const Confirmation = () => {
  if (value) {
    const passedDate = value.toLocaleDateString('en-GB')
    router.push(`/owner_booking?date=${passedDate}&minder_id=${minder_id}`);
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

        <Title order={1} style={{textAlign: "center"}}>
          📅Select a day to check booking availability📅
        </Title>

        <div style={{justifyContent: "center", display: "flex"}}>
        <DatePicker
          value={value}
          onChange={handleDateChange}
          size="lg"
          style={{marginBottom: "18px", width: "100%"}}/>
        </div>
        <Group style={{marginTop: "18px", justifyContent: "center"}}>
          <Button variant="outline" style={{marginRight: "14px"}} onClick={() => router.back()}>Back</Button>
          <Button onClick={Confirmation}>Confirm</Button>
        </Group>
      </Container>
    );
};

export default minder_datepicker;
