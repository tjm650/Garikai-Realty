import "@/index.css";

export const metadata = {
  title: "Garikai Realty - Admin Console",
  description: "Garikai Realty administration console",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
