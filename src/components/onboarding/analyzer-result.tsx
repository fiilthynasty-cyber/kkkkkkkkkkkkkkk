import { Card, CardContent } from "@/components/ui/card";

type AnalyzerResultProps = {
  profile: {
    company_name: string;
    product_summary: string;
    target_buyer: string;
    industry: string;
    keywords: string[];
    pain_points: string[];
    competitors: string[];
    buyer_roles: string[];
    search_phrases: string[];
  };
};

export function AnalyzerResult({ profile }: AnalyzerResultProps) {
  return (
    <Card>
      <CardContent className="space-y-4">
        <h2 className="text-xl font-semibold">Extracted Company Profile</h2>
        <Field label="Company Name" value={profile.company_name} />
        <Field label="Product Summary" value={profile.product_summary} />
        <Field label="Target Buyer" value={profile.target_buyer} />
        <Field label="Industry" value={profile.industry} />
        <TagField label="Keywords" values={profile.keywords} />
        <TagField label="Pain Points" values={profile.pain_points} />
        <TagField label="Competitors" values={profile.competitors} />
        <TagField label="Likely Buyer Roles" values={profile.buyer_roles} />
        <TagField label="Generated Search Phrases" values={profile.search_phrases} />
      </CardContent>
    </Card>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm font-semibold text-[#6f5a36]">{label}</p>
      <p className="text-sm">{value || "Not available"}</p>
    </div>
  );
}

function TagField({ label, values }: { label: string; values: string[] }) {
  return (
    <div>
      <p className="text-sm font-semibold text-[#6f5a36]">{label}</p>
      {values.length === 0 ? (
        <p className="text-sm">None extracted yet</p>
      ) : (
        <div className="mt-1 flex flex-wrap gap-2">
          {values.map((value) => (
            <span key={value} className="rounded-full bg-muted px-3 py-1 text-xs">
              {value}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
