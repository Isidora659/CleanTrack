import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, UserPlus } from "lucide-react";

const DOMS = ["Studentski grad", "Karaburma"];
const BLOKOVI = ["Blok 1", "Blok 2"];

export default function AdminUsers() {
  const [brojKartice, setBrojKartice] = useState("");
  const [password, setPassword] = useState("");
  const [dom, setDom] = useState("");
  const [blok, setBlok] = useState("");
  const [role, setRole] = useState<"student" | "admin">("student");
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brojKartice || !password || !dom) {
      toast({ title: "Greška", description: "Popunite sva obavezna polja.", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await supabase.functions.invoke("create-user", {
        body: {
          broj_kartice: brojKartice,
          password,
          dom,
          blok: dom === "Studentski grad" ? blok : null,
          role,
        },
      });

      if (res.error || res.data?.error) {
        throw new Error(res.data?.error || res.error?.message || "Greška pri kreiranju korisnika");
      }

      toast({ title: "Uspešno", description: `Korisnik ${brojKartice} je kreiran.` });
      setBrojKartice("");
      setPassword("");
      setDom("");
      setBlok("");
      setRole("student");
    } catch (err: any) {
      toast({ title: "Greška", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Registracija korisnika</h1>

        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5" /> Novi korisnik
            </CardTitle>
            <CardDescription>Kreirajte nalog za studenta ili admina</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="brojKartice">Broj kartice / Korisničko ime *</Label>
                <Input
                  id="brojKartice"
                  value={brojKartice}
                  onChange={(e) => setBrojKartice(e.target.value)}
                  placeholder="npr. 20210001"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Lozinka *</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimalno 6 karaktera"
                />
              </div>

              <div className="space-y-2">
                <Label>Uloga</Label>
                <Select value={role} onValueChange={(v) => setRole(v as "student" | "admin")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="student">Student</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Dom *</Label>
                <Select value={dom} onValueChange={setDom}>
                  <SelectTrigger><SelectValue placeholder="Izaberite dom" /></SelectTrigger>
                  <SelectContent>
                    {DOMS.map((d) => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {dom === "Studentski grad" && (
                <div className="space-y-2">
                  <Label>Blok</Label>
                  <Select value={blok} onValueChange={setBlok}>
                    <SelectTrigger><SelectValue placeholder="Izaberite blok" /></SelectTrigger>
                    <SelectContent>
                      {BLOKOVI.map((b) => (
                        <SelectItem key={b} value={b}>{b}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Kreiraj korisnika
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
