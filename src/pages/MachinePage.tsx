import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WashingMachine, Unlock, Lock, Package, Loader2, AlertCircle } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";

type MachineState = "checking" | "no_access" | "unlocked" | "running" | "done" | "locked";

export default function MachinePage() {
  const { machineId } = useParams<{ machineId: string }>();
  const { user } = useAuth();
  const [machine, setMachine] = useState<Tables<"machines"> | null>(null);
  const [reservation, setReservation] = useState<Tables<"reservations"> | null>(null);
  const [machineState, setMachineState] = useState<MachineState>("checking");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!machineId || !user) return;

    const check = async () => {
      const { data: m } = await supabase
        .from("machines")
        .select("*")
        .eq("id", machineId)
        .single();

      setMachine(m);

      if (!m) {
        setMachineState("no_access");
        setLoading(false);
        return;
      }

      const now = new Date();
      const today = now.toISOString().split("T")[0];
      const currentTime = now.toTimeString().slice(0, 8);

      const { data: res } = await supabase
        .from("reservations")
        .select("*")
        .eq("user_id", user.id)
        .eq("machine_id", machineId)
        .eq("datum", today)
        .lte("vreme_pocetka", currentTime)
        .gte("vreme_zavrsetka", currentTime)
        .eq("status", "PAID")
        .maybeSingle();

      setReservation(res);
      setMachineState(res ? "unlocked" : "no_access");
      setLoading(false);
    };

    check();
  }, [machineId, user]);

  const handleUnlock = () => setMachineState("running");
  const handlePickup = () => setMachineState("done");
  const handleLock = () => setMachineState("locked");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="animate-spin w-8 h-8 text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-2">
            <WashingMachine className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">
            {machine ? `Mašina #${machine.broj_masine}` : "Mašina nije pronađena"}
          </CardTitle>
          {machine && (
            <p className="text-muted-foreground">{machine.dom}{machine.blok ? ` / ${machine.blok}` : ""}</p>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {machineState === "no_access" && (
            <div className="text-center space-y-3 py-4">
              <AlertCircle className="w-12 h-12 mx-auto text-destructive opacity-60" />
              <p className="font-medium">Nemate pristup ovoj mašini</p>
              <p className="text-sm text-muted-foreground">
                Potrebna je aktivna, plaćena rezervacija za trenutni termin.
              </p>
            </div>
          )}

          {machineState === "unlocked" && reservation && (
            <div className="space-y-4">
              <div className="bg-muted rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Termin</span>
                  <span>{reservation.vreme_pocetka.slice(0, 5)} – {reservation.vreme_zavrsetka.slice(0, 5)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge className="bg-green-100 text-green-800">Plaćeno</Badge>
                </div>
              </div>
              <Button className="w-full h-14 text-lg gap-2" onClick={handleUnlock}>
                <Unlock className="w-5 h-5" /> Otključaj mašinu
              </Button>
            </div>
          )}

          {machineState === "running" && (
            <div className="text-center space-y-4 py-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center animate-spin" style={{ animationDuration: "3s" }}>
                <WashingMachine className="w-8 h-8 text-primary" />
              </div>
              <p className="font-medium">Mašina radi...</p>
              <Button className="w-full gap-2" variant="outline" onClick={handlePickup}>
                <Package className="w-5 h-5" /> Preuzmi veš
              </Button>
            </div>
          )}

          {machineState === "done" && (
            <div className="text-center space-y-4 py-4">
              <Package className="w-12 h-12 mx-auto text-accent" />
              <p className="font-medium">Veš je spreman za preuzimanje!</p>
              <Button className="w-full gap-2" onClick={handleLock}>
                <Lock className="w-5 h-5" /> Zaključaj mašinu
              </Button>
            </div>
          )}

          {machineState === "locked" && (
            <div className="text-center space-y-3 py-4">
              <Lock className="w-12 h-12 mx-auto text-green-600" />
              <p className="font-medium text-green-700">Mašina je zaključana</p>
              <p className="text-sm text-muted-foreground">Hvala što koristite CleanTrack!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
