import "@/index.css";
import Footer from "@/components/layout/Footer";

export const metadata = {
  title: "Garikai Realty - Admin Console",
  description: "Garikai Realty administration console",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Footer />
      </body>
    </html>
  );
}
