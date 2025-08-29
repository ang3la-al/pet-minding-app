import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/dropzone/styles.css";

import { MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { type Metadata } from "next";
import { type ReactNode } from "react";

import { theme } from "../theme";
import customParseFormat from "dayjs/plugin/customParseFormat";
import dayjs from "dayjs";

dayjs.extend(customParseFormat);

export const metadata: Metadata = {
  title: "TailSync",
  description: "Pet-minding services",
  metadataBase: new URL("https://www.tailsync.com"),
  openGraph: {
    title: "TailSync",
    description: "Pet-minding services",
    url: "https://www.tailsync.com",
    siteName: "TailSync",
    type: "website",
  },
  keywords: ["pet", "pet-minding", "pet care", "TailSync"],
  authors: [{ name: "TailSync" }],
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  viewport: {
    width: "device-width",
    initialScale: 1,
    minimumScale: 1,
    userScalable: false,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-mantine-color-scheme="light">
      <body>
        <MantineProvider theme={theme} forceColorScheme="light">
          <Notifications />
          {children}
        </MantineProvider>
      </body>
    </html>
  );
}