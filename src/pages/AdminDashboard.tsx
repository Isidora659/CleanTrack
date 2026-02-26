import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Loader2, CheckCircle, Search } from "lucide-react";
import { format } from "date-fns";
import { sr } from "date-fns/locale";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface ReservationRow {
  id: string;
  datum: string;
  vreme_pocetka: string;
  vreme_zavrsetka: string;
  payment_type: string;
  status: string;
  profiles: { broj_kartice: string; dom: string; blok: string | null } | null;
  machines: { broj_masine: number; dom: string; blok: string | null } | null;
}

const statusColors: Record<string, string> = {
  PAID: "bg-green-100 text-green-800",
  PENDING: "bg-yellow-100 text-yellow-800",
  CANCELED: "bg-red-100 text-red-800",
};

export default function AdminDashboard() {
  const [reservations, setReservations] = useState<ReservationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState("");
  const { toast } = useToast();

  const fetchReservations = async () => {
    setLoading(true);
    let q = supabase
      .from("reservations")
      .select("*, profiles!reservations_user_id_fkey(broj_kartice, dom, blok), machines(broj_masine, dom, blok)")
      .order("datum", { ascending: false })
      .order("vreme_pocetka", { ascending: true });

    if (dateFilter) {
      q = q.eq("datum", dateFilter);
    }

    const { data } = await q;
    setReservations((data as unknown as ReservationRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchReservations(); }, [dateFilter]);

  const confirmPayment = async (id: string) => {
    const { error } = await supabase
      .from("reservations")
      .update({ status: "PAID" as const })
      .eq("id", id);
    if (error) {
      toast({ title: "Greška", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Uspešno", description: "Plaćanje potvrđeno." });
      fetchReservations();
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-muted-foreground" />
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-auto"
              placeholder="Filtriraj po datumu"
            />
            {dateFilter && (
              <Button variant="ghost" size="sm" onClick={() => setDateFilter("")}>
                Resetuj
              </Button>
            )}
          </div>
        </div>

        <Card>
          <CardHeader><CardTitle>Rezervacije ({reservations.length})</CardTitle></CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin" /></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kartica</TableHead>
                    <TableHead>Dom/Blok</TableHead>
                    <TableHead>Datum</TableHead>
                    <TableHead>Termin</TableHead>
                    <TableHead>Mašina</TableHead>
                    <TableHead>Plaćanje</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reservations.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono">{r.profiles?.broj_kartice}</TableCell>
                      <TableCell>{r.profiles?.dom}{r.profiles?.blok ? ` / ${r.profiles.blok}` : ""}</TableCell>
                      <TableCell>{format(new Date(r.datum), "d. MMM", { locale: sr })}</TableCell>
                      <TableCell className="text-sm">{r.vreme_pocetka.slice(0, 5)}–{r.vreme_zavrsetka.slice(0, 5)}</TableCell>
                      <TableCell>#{r.machines?.broj_masine}</TableCell>
                      <TableCell><Badge variant="outline">{r.payment_type === "ONLINE" ? "Online" : "Gotovina"}</Badge></TableCell>
                      <TableCell><Badge className={statusColors[r.status]}>{r.status}</Badge></TableCell>
                      <TableCell>
                        {r.status === "PENDING" && (
                          <Button size="sm" variant="outline" className="gap-1" onClick={() => confirmPayment(r.id)}>
                            <CheckCircle className="w-3 h-3" /> Potvrdi
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
