import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarPlus, Clock, WashingMachine, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { sr } from "date-fns/locale";
import type { Tables } from "@/integrations/supabase/types";
import Layout from "@/components/Layout";

type Reservation = Tables<"reservations"> & { machines: Tables<"machines"> | null };

const statusColors: Record<string, string> = {
  PAID: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  PENDING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  CANCELED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

const statusLabels: Record<string, string> = {
  PAID: "Plaćeno",
  PENDING: "Čeka uplatu",
  CANCELED: "Otkazano",
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("reservations")
      .select("*, machines(*)")
      .eq("user_id", user.id)
      .order("datum", { ascending: false })
      .then(({ data }) => {
        setReservations((data as Reservation[]) ?? []);
        setLoading(false);
      });
  }, [user]);

  const activeReservation = reservations.find(
    (r) => (r.status === "PAID" || r.status === "PENDING") &&
      (r.datum > new Date().toISOString().split("T")[0] ||
        (r.datum === new Date().toISOString().split("T")[0] && r.vreme_zavrsetka > new Date().toTimeString().slice(0, 5)))
  );

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight">Moje rezervacije</h1>
          {!activeReservation && (
            <Link to="/booking">
              <Button className="gap-2">
                <CalendarPlus className="w-4 h-4" /> Zakaži termin
              </Button>
            </Link>
          )}
        </div>

        {activeReservation && (
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Aktivna rezervacija
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="font-medium">
                  {format(new Date(activeReservation.datum), "EEEE, d. MMMM", { locale: sr })}
                </span>
                <span>{activeReservation.vreme_pocetka.slice(0, 5)} – {activeReservation.vreme_zavrsetka.slice(0, 5)}</span>
                <span className="flex items-center gap-1">
                  <WashingMachine className="w-4 h-4" />
                  Mašina #{activeReservation.machines?.broj_masine}
                </span>
                <Badge className={statusColors[activeReservation.status]}>
                  {statusLabels[activeReservation.status]}
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin w-6 h-6 text-muted-foreground" /></div>
        ) : reservations.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <WashingMachine className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Nemate rezervacija. Zakažite prvi termin!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {reservations.map((r) => (
              <Card key={r.id} className="hover:shadow-md transition-shadow">
                <CardContent className="py-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-medium">
                      {format(new Date(r.datum), "d. MMM yyyy", { locale: sr })}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {r.vreme_pocetka.slice(0, 5)} – {r.vreme_zavrsetka.slice(0, 5)} · Mašina #{r.machines?.broj_masine} · {r.machines?.dom}{r.machines?.blok ? ` / ${r.machines.blok}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{r.payment_type === "ONLINE" ? "Online" : "Gotovina"}</Badge>
                    <Badge className={statusColors[r.status]}>{statusLabels[r.status]}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
