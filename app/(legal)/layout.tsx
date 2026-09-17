import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar />
      <main className="container-page container-narrow min-h-[70vh] pt-28 pb-20 sm:pt-32">
        {children}
      </main>
      <Footer />
    </>
  );
}
