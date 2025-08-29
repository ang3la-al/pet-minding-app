"use client";

import { createTheme } from "@mantine/core";

export const theme = createTheme({
  /* Put your mantine theme override here */
  fontFamily: 'Helvetica, sans-serif',
  components: {
    Button: {
      defaultProps: {
        variant: "gradient",
        gradient: { from: '#dc0c61', to: '#fb6f19', deg: 30 },
      },
    },
    Container: {
      defaultProps: {
        px: "md",
        size: "md",
      },
    }
  }
});