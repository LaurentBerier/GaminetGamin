import { useLang } from "@/contexts/LangContext";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const labels = {
  fr: { read: "(lire les conditions)", title: "Conditions du programme P’tits Artistes", intro: "Les règles de participation présentées dans le programme.", close: "Revenir au formulaire" },
  en: { read: "(read terms)", title: "Little Artists program terms", intro: "The participation rules presented in the program.", close: "Return to the form" },
  es: { read: "(leer condiciones)", title: "Condiciones del programa Pequeños Artistas", intro: "Las reglas de participación presentadas en el programa.", close: "Volver al formulario" },
};

export function ProgramTerms() {
  const { lang, t } = useLang();
  const copy = labels[lang];
  const program = t.p_tits_artistes;
  const sections = [
    [program.faq1_q, program.faq1_r],
    [program.form_consent1, program.step2_texte],
    [program.faq2_q, program.faq2_r],
    [program.step3_titre, program.step3_texte],
    [program.cause_titre, program.cause_texte],
    [program.faq4_q, program.faq4_r],
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="rounded-sm text-left underline text-stone-900 underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" data-testid="program-terms-trigger">
          {copy.read}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl bg-stone-50 text-stone-900" data-testid="program-terms-dialog">
        <DialogHeader className="pr-6">
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.intro}</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 text-sm leading-relaxed">
          {sections.map(([title, body]) => (
            <section key={title}>
              <h3 className="mb-1 font-bold">{title}</h3>
              <p className="text-stone-600">{body}</p>
            </section>
          ))}
        </div>
        <DialogClose asChild>
          <button type="button" className="mt-2 rounded-full bg-stone-900 px-5 py-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
            {copy.close}
          </button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
