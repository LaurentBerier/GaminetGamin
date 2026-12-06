import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { LangProvider } from "@/contexts/LangContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PageScrollReset } from "@/components/PageScrollReset";
import { lazy, Suspense, useEffect } from "react";

const AdminDashboardPage = lazy(() => import("@/pages/AdminDashboardPage"));
const HomePage = lazy(() => import("@/pages/HomePage"));
const BoutiquePage = lazy(() => import("@/pages/BoutiquePage"));
const ProduitPage = lazy(() => import("@/pages/ProduitPage"));
const AproposPage = lazy(() => import("@/pages/AproposPage"));
const ArtistesPage = lazy(() => import("@/pages/ArtistesPage"));
const ContactPage = lazy(() => import("@/pages/ContactPage"));
const NotFound = lazy(() => import("@/pages/not-found"));
const CollectionVotingPage = lazy(() => import("@/pages/CollectionVotingPage").then((module) => ({ default: module.CollectionPreview })));

function RedirectToFr() {
  const [, setLocation] = useLocation();
  useEffect(() => {
    setLocation("/fr");
  }, [setLocation]);
  return null;
}

function AppLayout() {
  const [location] = useLocation();
  const isVotingStorefront = ["/fr/boutique", "/en/shop", "/es/tienda"].includes(location.replace(/\/$/, ""));

  const isAdmin = location === "/admin" || location === "/admin/";
  const loadingLabel = location.startsWith('/en') ? 'Loading…' : location.startsWith('/es') ? 'Cargando…' : 'Chargement…';

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <Header />
      <div className="flex-1">
        <Suspense fallback={<><PageScrollReset /><main role="status" className="grid min-h-[70vh] place-items-center text-stone-500">{loadingLabel}</main></>}>
          {isAdmin ? <AdminDashboardPage /> : isVotingStorefront ? <CollectionVotingPage key={location} /> : <Switch>
          <Route path="/" component={RedirectToFr} />
          <Route path="/fr" component={HomePage} />
          <Route path="/fr/boutique" component={BoutiquePage} />
          <Route path="/fr/boutique/:id" component={ProduitPage} />
          <Route path="/fr/apropos" component={AproposPage} />
          <Route path="/fr/artistes" component={ArtistesPage} />
          <Route path="/fr/contact" component={ContactPage} />
          <Route path="/en" component={HomePage} />
          <Route path="/en/shop" component={BoutiquePage} />
          <Route path="/en/shop/:id" component={ProduitPage} />
          <Route path="/en/about" component={AproposPage} />
          <Route path="/en/little-monsters" component={ArtistesPage} />
          <Route path="/en/contact" component={ContactPage} />
          <Route path="/es" component={HomePage} />
          <Route path="/es/tienda" component={BoutiquePage} />
          <Route path="/es/tienda/:id" component={ProduitPage} />
          <Route path="/es/nosotros" component={AproposPage} />
          <Route path="/es/pequenos-monstruos" component={ArtistesPage} />
          <Route path="/es/contacto" component={ContactPage} />
          <Route component={NotFound} />
          </Switch>}
          <PageScrollReset />
        </Suspense>
      </div>
      {!isAdmin && <Footer />}
    </div>
  );
}

function App() {
  return (
    <LangProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <AppLayout />
      </WouterRouter>
    </LangProvider>
  );
}

export default App;
