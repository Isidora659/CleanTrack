import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { WashingMachine, CreditCard, Banknote, Loader2, ArrowLeft, ArrowRight, Check, AlertCircle } from "lucide-react";
import { format, addDays, isBefore, startOfDay } from "date-fns";
import { sr } from "date-fns/locale";
import type { Tables } from "@/integrations/supabase/types";

const TIME_SLOTS = [
  { start: "08:00:00", end: "11:00:00", label: "08:00 – 11:00" },
  { start: "11:00:00", end: "14:00:00", label: "11:00 – 14:00" },
  { start: "14:00:00", end: "17:00:00", label: "14:00 – 17:00" },
  { start: "17:00:00", end: "20:00:00", label: "17:00 – 20:00" },
];

type Step = "date" | "time" | "machine" | "payment" | "confirm";

export default function Booking() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [step, setStep] = useState<Step>("date");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [selectedSlot, setSelectedSlot] = useState<typeof TIME_SLOTS[0] | null>(null);
  const [machines, setMachines] = useState<Tables<"machines">[]>([]);
  const [bookedMachineIds, setBookedMachineIds] = useState<string[]>([]);
  const [selectedMachine, setSelectedMachine] = useState<Tables<"machines"> | null>(null);
  const [paymentType, setPaymentType] = useState<"ONLINE" | "CASH" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loadingMachines, setLoadingMachines] = useState(false);
  const [hasActive, setHasActive] = useState<boolean | null>(null);
  const [checkingActive, setCheckingActive] = useState(true);

  const today = startOfDay(new Date());
  const maxDate = addDays(today, 10);

  // Check if user already has an active reservation
  useEffect(() => {
    if (!user) return;
    setCheckingActive(true);
    supabase.rpc("has_active_reservation", { _user_id: user.id }).then(({ data }) => {
      setHasActive(data ?? false);
      setCheckingActive(false);
    });
  }, [user]);

  // Load machines when slot is selected
  useEffect(() => {
    if (!selectedDate || !selectedSlot || !profile) return;
    setLoadingMachines(true);

    const datumStr = format(selectedDate, "yyyy-MM-dd");

    Promise.all([
      supabase
        .from("machines")
        .select("*")
        .eq("dom", profile.dom)
        .eq("status", "ACTIVE")
        .order("broj_masine"),
      supabase
        .from("reservations")
        .select("machine_id")
        .eq("datum", datumStr)
        .eq("vreme_pocetka", selectedSlot.start)
        .in("status", ["PAID", "PENDING"]),
    ]).then(([machineRes, resRes]) => {
      setMachines(machineRes.data ?? []);
      setBookedMachineIds((resRes.data ?? []).map((r) => r.machine_id));
      setLoadingMachines(false);
    });
  }, [selectedDate, selectedSlot, profile]);

  const handleSubmit = async () => {
    if (!user || !selectedDate || !selectedSlot || !selectedMachine || !paymentType) return;
    setSubmitting(true);

    const { error } = await supabase.from("reservations").insert({
      user_id: user.id,
      machine_id: selectedMachine.id,
      datum: format(selectedDate, "yyyy-MM-dd"),
      vreme_pocetka: selectedSlot.start,
      vreme_zavrsetka: selectedSlot.end,
      payment_type: paymentType,
      status: paymentType === "ONLINE" ? "PAID" : "PENDING",
    });

    if (error) {
      toast({ title: "Greška", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Uspešno!", description: "Rezervacija je kreirana." });
      navigate("/dashboard");
    }
    setSubmitting(false);
  };

  const isSlotPast = (slot: typeof TIME_SLOTS[0]) => {
    if (!selectedDate) return false;
    const now = new Date();
    if (format(selectedDate, "yyyy-MM-dd") > format(now, "yyyy-MM-dd")) return false;
    return slot.start <= format(now, "HH:mm:ss");
  };

  const steps: { key: Step; label: string }[] = [
    { key: "date", label: "Datum" },
    { key: "time", label: "Termin" },
    { key: "machine", label: "Mašina" },
    { key: "payment", label: "Plaćanje" },
    { key: "confirm", label: "Potvrda" },
  ];

  const stepIndex = steps.findIndex((s) => s.key === step);

  if (checkingActive) {
    return (
      <Layout>
        <div className="flex justify-center py-12"><Loader2 className="animate-spin w-6 h-6 text-muted-foreground" /></div>
      </Layout>
    );
  }

  if (hasActive) {
    return (
      <Layout>
        <div className="space-y-6">
          <h1 className="text-2xl font-bold tracking-tight">Zakaži termin</h1>
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="py-8 text-center space-y-4">
              <AlertCircle className="w-12 h-12 mx-auto text-destructive opacity-60" />
              <p className="font-medium text-lg">Već imate aktivnu rezervaciju</p>
              <p className="text-sm text-muted-foreground">
                Možete imati samo jednu aktivnu rezervaciju. Sačekajte da vaš termin prođe ili otkažite postojeću rezervaciju.
              </p>
              <Link to="/dashboard">
                <Button variant="outline" className="mt-2">Nazad na pregled</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          {step !== "date" && (
            <Button variant="ghost" size="icon" onClick={() => setStep(steps[stepIndex - 1].key)}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
          )}
          <h1 className="text-2xl font-bold tracking-tight">Zakaži termin</h1>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-1">
          {steps.map((s, i) => (
            <div key={s.key} className="flex items-center gap-1 flex-1">
              <div className={`h-1.5 rounded-full flex-1 transition-colors ${i <= stepIndex ? "bg-primary" : "bg-muted"}`} />
            </div>
          ))}
        </div>

        {/* Step: Date */}
        {step === "date" && (
          <Card>
            <CardHeader><CardTitle>Izaberite datum</CardTitle></CardHeader>
            <CardContent className="flex justify-center">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(d) => {
                  setSelectedDate(d);
                  if (d) setStep("time");
                }}
                disabled={(date) => isBefore(date, today) || date > maxDate}
                locale={sr}
              />
            </CardContent>
          </Card>
        )}

        {/* Step: Time */}
        {step === "time" && selectedDate && (
          <Card>
            <CardHeader>
              <CardTitle>
                Izaberite termin – {format(selectedDate, "d. MMMM", { locale: sr })}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              {TIME_SLOTS.map((slot) => {
                const past = isSlotPast(slot);
                return (
                  <Button
                    key={slot.start}
                    variant="outline"
                    className={`h-16 text-base ${past ? "opacity-40 cursor-not-allowed" : ""}`}
                    disabled={past}
                    onClick={() => {
                      setSelectedSlot(slot);
                      setStep("machine");
                    }}
                  >
                    {slot.label}
                  </Button>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Step: Machine */}
        {step === "machine" && (
          <Card>
            <CardHeader>
              <CardTitle>
                Izaberite mašinu – {selectedSlot?.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingMachines ? (
                <div className="flex justify-center py-8"><Loader2 className="animate-spin" /></div>
              ) : machines.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nema dostupnih mašina.</p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                  {machines.map((m) => {
                    const booked = bookedMachineIds.includes(m.id);
                    return (
                      <Button
                        key={m.id}
                        variant={selectedMachine?.id === m.id ? "default" : "outline"}
                        className="h-16 flex flex-col gap-1"
                        disabled={booked}
                        onClick={() => {
                          setSelectedMachine(m);
                          setStep("payment");
                        }}
                      >
                        <WashingMachine className="w-5 h-5" />
                        <span className="text-xs">#{m.broj_masine}</span>
                      </Button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step: Payment */}
        {step === "payment" && (
          <Card>
            <CardHeader><CardTitle>Način plaćanja</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <Button
                variant={paymentType === "ONLINE" ? "default" : "outline"}
                className="h-24 flex flex-col gap-2"
                onClick={() => { setPaymentType("ONLINE"); setStep("confirm"); }}
              >
                <CreditCard className="w-6 h-6" />
                <span>Online</span>
                <span className="text-xs opacity-70">Odmah plaćeno</span>
              </Button>
              <Button
                variant={paymentType === "CASH" ? "default" : "outline"}
                className="h-24 flex flex-col gap-2"
                onClick={() => { setPaymentType("CASH"); setStep("confirm"); }}
              >
                <Banknote className="w-6 h-6" />
                <span>Gotovina</span>
                <span className="text-xs opacity-70">Plati na blagajni</span>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step: Confirm */}
        {step === "confirm" && selectedDate && selectedSlot && selectedMachine && paymentType && (
          <Card>
            <CardHeader><CardTitle>Potvrdite rezervaciju</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Datum</span>
                  <span className="font-medium">{format(selectedDate, "EEEE, d. MMMM yyyy", { locale: sr })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Termin</span>
                  <span className="font-medium">{selectedSlot.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mašina</span>
                  <span className="font-medium">#{selectedMachine.broj_masine} – {selectedMachine.dom}{selectedMachine.blok ? ` / ${selectedMachine.blok}` : ""}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Plaćanje</span>
                  <Badge variant="outline">{paymentType === "ONLINE" ? "Online" : "Gotovina"}</Badge>
                </div>
              </div>
              <Button className="w-full h-12 text-base gap-2" onClick={handleSubmit} disabled={submitting}>
                {submitting ? <Loader2 className="animate-spin" /> : <><Check className="w-5 h-5" /> Potvrdi rezervaciju</>}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
