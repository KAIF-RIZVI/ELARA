"use client";

import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  getProfile, 
  updateProfile, 
  disconnectGitHubProfile,
  DeveloperProfile 
} from "@/lib/api-client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { TagInput } from "@/components/ui/tag-input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Link as LinkIcon, 
  DownloadCloud, 
  Box, 
  Settings, 
  HardDrive, 
  Cpu, 
  Shield, 
  Globe, 
  TerminalSquare, 
  Briefcase, 
  ExternalLink, 
  RefreshCw, 
  Unlink 
} from "lucide-react";

// Custom scalable GitHub SVG icon
const GitHubIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
  </svg>
);

// Helper function for converting arrays to JSONB compatible dicts
const toDict = (arr: string[]) => arr.reduce((acc, val) => ({ ...acc, [val]: true }), {});
const fromDict = (dict?: Record<string, any>) => dict ? Object.keys(dict) : [];

const profileSchema = z.object({
  first_name: z.any().optional(),
  last_name: z.any().optional(),
  display_name: z.any().optional(),
  username: z.any().optional(),
  bio: z.any().optional(),
  location: z.any().optional(),
  timezone: z.any().optional(),
  primary_language: z.any().optional(),
  
  company: z.any().optional(),
  organization: z.any().optional(),
  designation: z.any().optional(),
  primary_role: z.any().optional(),
  experience_years: z.any().optional(),
  
  github_username: z.any().optional(),
  twitter_username: z.any().optional(),
  linkedin_url: z.any().optional(),
  portfolio_url: z.any().optional(),
  website: z.any().optional(),
  
  // Handled by controller/TagInput
  tech_stack: z.any().optional(),
  frameworks: z.any().optional(),
  databases: z.any().optional(),
  cloud_platforms: z.any().optional(),
  devops_tools: z.any().optional(),
  ai_ml_technologies: z.any().optional(),
  areas_of_expertise: z.any().optional(),
  skills: z.any().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const COMMON_SUGGESTIONS: Record<string, string[]> = {
  tech_stack: ["JavaScript", "TypeScript", "Python", "Go", "Rust", "Java", "C++", "Ruby", "PHP"],
  frameworks: ["React", "Next.js", "Vue", "Angular", "FastAPI", "Django", "Spring Boot", "Express"],
  databases: ["PostgreSQL", "MySQL", "MongoDB", "Redis", "Elasticsearch", "Cassandra", "DynamoDB"],
  cloud_platforms: ["AWS", "Google Cloud", "Azure", "Vercel", "Heroku", "DigitalOcean", "Cloudflare"],
  devops_tools: ["Docker", "Kubernetes", "GitHub Actions", "GitLab CI", "Terraform", "Ansible", "Jenkins"],
  ai_ml_technologies: ["PyTorch", "TensorFlow", "Scikit-Learn", "Hugging Face", "LangChain", "OpenAI API", "Pandas"],
  areas_of_expertise: ["Frontend", "Backend", "Full Stack", "DevOps", "Machine Learning", "Data Engineering", "Security", "System Design"],
  skills: ["System Architecture", "Leadership", "Agile", "Code Review", "Problem Solving", "CI/CD", "Security", "Testing"],
};

const TIMEZONE_OPTIONS = [
  { label: "UTC (Coordinated Universal Time)", value: "UTC" },
  { label: "(GMT-08:00) Pacific Time (US & Canada)", value: "America/Los_Angeles" },
  { label: "(GMT-07:00) Mountain Time (US & Canada)", value: "America/Denver" },
  { label: "(GMT-06:00) Central Time (US & Canada)", value: "America/Chicago" },
  { label: "(GMT-05:00) Eastern Time (US & Canada)", value: "America/New_York" },
  { label: "(GMT-04:00) Atlantic Time (Canada)", value: "America/Halifax" },
  { label: "(GMT-03:00) Brasilia / Sao Paulo", value: "America/Sao_Paulo" },
  { label: "(GMT+00:00) London / Edinburgh", value: "Europe/London" },
  { label: "(GMT+01:00) Paris / Berlin / Rome", value: "Europe/Paris" },
  { label: "(GMT+01:00) Amsterdam / Stockholm", value: "Europe/Amsterdam" },
  { label: "(GMT+02:00) Cairo / Athens / Helsinki", value: "Europe/Helsinki" },
  { label: "(GMT+02:00) Johannesburg / South Africa", value: "Africa/Johannesburg" },
  { label: "(GMT+03:00) Moscow / Istanbul", value: "Europe/Moscow" },
  { label: "(GMT+04:00) Dubai / Abu Dhabi", value: "Asia/Dubai" },
  { label: "(GMT+05:30) India Standard Time (Kolkata / Mumbai)", value: "Asia/Kolkata" },
  { label: "(GMT+07:00) Bangkok / Hanoi / Jakarta", value: "Asia/Bangkok" },
  { label: "(GMT+08:00) Singapore / Hong Kong / Taipei", value: "Asia/Singapore" },
  { label: "(GMT+08:00) China Standard Time (Beijing / Shanghai)", value: "Asia/Shanghai" },
  { label: "(GMT+09:00) Japan Standard Time (Tokyo)", value: "Asia/Tokyo" },
  { label: "(GMT+09:00) Korea Standard Time (Seoul)", value: "Asia/Seoul" },
  { label: "(GMT+10:00) Australian Eastern Standard Time (Sydney / Melbourne)", value: "Australia/Sydney" },
  { label: "(GMT+12:00) New Zealand Standard Time (Auckland / Wellington)", value: "Pacific/Auckland" },
];

interface FieldProps {
  label: string;
  value?: string | number | null;
  name: keyof ProfileFormValues;
  type?: string;
  options?: { label: string; value: string }[];
  isEditing: boolean;
  register: any;
  errors: any;
}

const Field = ({ label, value, name, type = "text", options, isEditing, register, errors }: FieldProps) => {
  if (!isEditing) {
    return (
      <div className="py-2.5 px-3 rounded-md hover:bg-[#21262d]/40 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4 border-b border-[#21262d] last:border-0">
        <span className="text-xs font-medium text-[#7d8590] w-full sm:w-1/3">{label}</span>
        <span className="text-sm font-medium text-[#e6edf3] flex-1 truncate">
          {value || <span className="text-[#7d8590]/50 italic font-normal text-xs">Not specified</span>}
        </span>
      </div>
    );
  }
  return (
    <div className="py-2 px-1 flex flex-col gap-1.5">
      <Label className="text-xs font-medium text-[#7d8590]">{label}</Label>
      {options ? (
        <select
          defaultValue={value ?? ""}
          {...register(name)}
          className="bg-[#0d1117] border border-[#30363d] rounded-md h-9 px-3 text-sm text-[#e6edf3] focus-visible:outline-none focus-visible:border-[#2f81f7] w-full transition-colors"
        >
          <option value="" className="bg-[#161b22] text-[#7d8590]">Select {label}...</option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#161b22] text-[#e6edf3]">
              {opt.label}
            </option>
          ))}
          {value && !options.some(o => o.value === value) && (
            <option value={value as string} className="bg-[#161b22] text-[#e6edf3]">{value as string}</option>
          )}
        </select>
      ) : (
        <Input 
          type={type}
          defaultValue={value ?? ""}
          {...register(name, type === "number" ? { valueAsNumber: true } : {})}
          className="bg-[#0d1117] border-[#30363d] text-[#e6edf3] placeholder:text-[#7d8590] h-9 text-sm focus-visible:border-[#2f81f7]" 
          placeholder={label}
        />
      )}
      {errors[name] && <span className="text-xs text-rose-400">{errors[name]?.message as string}</span>}
    </div>
  );
};

interface TagFieldProps {
  label: string;
  name: string;
  isEditing: boolean;
  profile: any;
  control: any;
}

const TagField = ({ label, name, isEditing, profile, control }: TagFieldProps) => {
  if (!isEditing) {
    const tags = fromDict((profile as any)?.[name]);
    return (
      <div className="py-3 px-3 border-b border-[#21262d] last:border-0">
        <span className="text-xs font-medium text-[#7d8590] block mb-2">{label}</span>
        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t: string, i: number) => (
              <span key={i} className="px-2.5 py-1 text-xs font-medium rounded-md bg-[#21262d] border border-[#30363d] text-[#e6edf3]">
                {t}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-[#7d8590]/50 italic font-normal">Not specified</span>
        )}
      </div>
    );
  }
  return (
    <div className="py-2 px-1 flex flex-col gap-1.5">
      <Label className="text-xs font-medium text-[#7d8590]">{label}</Label>
      <Controller
        name={name as any}
        control={control}
        render={({ field }) => (
          <TagInput
            placeholder={`Add ${label.toLowerCase()} (press Enter)`}
            tags={field.value || []}
            setTags={field.onChange}
            suggestions={COMMON_SUGGESTIONS[name] || []}
          />
        )}
      />
    </div>
  );
};

const ReadOnlyField = ({ label, value }: { label: string, value: any }) => (
  <div className="py-2.5 px-3 rounded-md hover:bg-[#21262d]/40 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4 border-b border-[#21262d] last:border-0 overflow-hidden">
    <span className="text-xs font-medium text-[#7d8590] w-full sm:w-1/3 shrink-0">{label}</span>
    <span className="text-sm font-medium text-[#e6edf3] flex-1 truncate">{value || "-"}</span>
  </div>
);

export default function ProfileDashboard() {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["profile"],
    queryFn: getProfile,
    retry: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    shouldUnregister: false,
  });

  useEffect(() => {
    if (data?.profile) {
      const p = data.profile;
      reset({
        first_name: p.first_name || "",
        last_name: p.last_name || "",
        display_name: p.display_name || "",
        username: p.username || "",
        bio: p.bio || "",
        location: p.location || "",
        timezone: p.timezone || "",
        primary_language: p.primary_language || "",
        
        company: p.company || "",
        organization: p.organization || "",
        designation: p.designation || "",
        primary_role: p.primary_role || "",
        experience_years: p.experience_years || undefined,
        
        github_username: p.github_username || "",
        twitter_username: p.twitter_username || "",
        linkedin_url: p.linkedin_url || "",
        portfolio_url: p.portfolio_url || "",
        website: p.website || "",
        
        tech_stack: fromDict(p.tech_stack),
        frameworks: fromDict(p.frameworks),
        databases: fromDict(p.databases),
        cloud_platforms: fromDict(p.cloud_platforms),
        devops_tools: fromDict(p.devops_tools),
        ai_ml_technologies: fromDict(p.ai_ml_technologies),
        areas_of_expertise: fromDict(p.areas_of_expertise),
        skills: fromDict(p.skills),
      });
    }
  }, [data, reset]);

  const mutation = useMutation({
    mutationFn: async (formData: ProfileFormValues) => {
      const payload: DeveloperProfile = {
        ...formData,
        experience_years: (formData.experience_years === "" || formData.experience_years === undefined || isNaN(Number(formData.experience_years))) ? undefined : Number(formData.experience_years),
        tech_stack: toDict(formData.tech_stack || []),
        frameworks: toDict(formData.frameworks || []),
        databases: toDict(formData.databases || []),
        cloud_platforms: toDict(formData.cloud_platforms || []),
        devops_tools: toDict(formData.devops_tools || []),
        ai_ml_technologies: toDict(formData.ai_ml_technologies || []),
        areas_of_expertise: toDict(formData.areas_of_expertise || []),
        skills: toDict(formData.skills || []),
      };
      
      return updateProfile(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      await refetch();
      setIsEditing(false);
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: disconnectGitHubProfile,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      await refetch();
    },
  });

  const connectGitHub = () => {
    window.location.href = "/api/v1/profiles/github/authorize";
  };

  if (isLoading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#7d8590]" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col h-full min-h-[400px] items-center justify-center gap-4">
        <XCircle className="h-10 w-10 text-rose-500" />
        <div className="text-center">
          <h3 className="text-lg font-semibold text-[#e6edf3]">Failed to load profile</h3>
          <p className="text-sm text-[#7d8590] mt-1">There was an issue communicating with the server.</p>
        </div>
        <Button variant="outline" onClick={() => refetch()} className="mt-2 bg-[#21262d] border-[#30363d] text-[#e6edf3] hover:bg-[#30363d]">
          Try Again
        </Button>
      </div>
    );
  }

  const { profile, account, stats, connected_accounts } = data;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8 animate-in fade-in duration-500 overflow-x-hidden w-full">
      
      {/* HEADER SECTION CARD */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <Avatar className="w-16 h-16 rounded-full border-2 border-[#30363d] shadow-md shrink-0">
            <AvatarImage src={(account as any).avatar_url || profile.github_avatar_url || ""} className="rounded-full object-cover" />
            <AvatarFallback className="rounded-full bg-[#21262d] text-[#e6edf3] text-xl font-bold">
              {profile.display_name?.charAt(0) || account.email.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-[#e6edf3] leading-tight truncate">
                {profile.display_name || profile.first_name || "Enterprise User"}
              </h1>
              <span className="px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded-md bg-[#2f81f7]/15 text-[#2f81f7] border border-[#2f81f7]/30">
                {account.workspace_role || "Member"}
              </span>
            </div>
            <p className="text-sm text-[#7d8590] mt-1 truncate">
              {profile.designation || "Developer"} {profile.company ? `at ${profile.company}` : `• ${account.workspace_name || "ELARA"}`}
            </p>
          </div>
        </div>

        {/* Completion Meter & Actions */}
        <div className="flex items-center gap-5 w-full md:w-auto shrink-0 justify-between md:justify-end">
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#7d8590] uppercase tracking-wider font-semibold">Completion</span>
              <span className="text-sm font-bold text-[#e6edf3]">{profile.profile_completion_percentage || 0}%</span>
            </div>
            <div className="w-28 sm:w-36 h-2 bg-[#21262d] border border-[#30363d] rounded-full overflow-hidden mt-1.5">
              <div 
                className="h-full bg-gradient-to-r from-[#2f81f7] to-emerald-400 rounded-full transition-all duration-1000"
                style={{ width: `${profile.profile_completion_percentage || 0}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button 
              variant={isEditing ? "default" : "outline"}
              className={`h-9 px-4 text-xs font-semibold rounded-md transition-all shadow-sm ${
                isEditing 
                  ? "bg-[#2f81f7] hover:bg-[#2f81f7]/90 text-white border-0" 
                  : "bg-[#21262d] hover:bg-[#30363d] text-[#e6edf3] border border-[#30363d] hover:border-[#8b949e]"
              }`}
              onClick={() => {
                if (isEditing) {
                  handleSubmit(
                    (formData) => mutation.mutate(formData),
                    (errors) => {
                      console.error("Validation errors:", errors);
                      alert("Unable to save profile: please review form inputs.");
                    }
                  )();
                } else {
                  setIsEditing(true);
                }
              }}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : null}
              {isEditing ? "Save Profile" : "Edit Profile"}
            </Button>
            {isEditing && (
              <Button 
                variant="ghost" 
                className="h-9 px-3 text-xs text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d] rounded-md" 
                onClick={() => { setIsEditing(false); reset(); }}
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN */}
        <div className="xl:col-span-2 space-y-8">
          
          {/* SECTION 1: BASIC INFORMATION */}
          <section className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 border-b border-[#21262d] bg-[#161b22] flex items-center gap-2">
              <Box className="w-4 h-4 text-[#7d8590]" />
              <h2 className="text-sm font-semibold text-[#e6edf3]">Basic Information</h2>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
              <div className="space-y-0">
                <Field label="First Name" name="first_name" value={profile.first_name} isEditing={isEditing} register={register} errors={errors} />
                <Field label="Last Name" name="last_name" value={profile.last_name} isEditing={isEditing} register={register} errors={errors} />
                <Field label="Display Name" name="display_name" value={profile.display_name} isEditing={isEditing} register={register} errors={errors} />
                <Field label="Username" name="username" value={profile.username} isEditing={isEditing} register={register} errors={errors} />
              </div>
              <div className="space-y-0">
                <ReadOnlyField label="Email Address" value={account.email} />
                <Field label="Location" name="location" value={profile.location} isEditing={isEditing} register={register} errors={errors} />
                <Field label="Timezone" name="timezone" options={TIMEZONE_OPTIONS} value={profile.timezone} isEditing={isEditing} register={register} errors={errors} />
                <Field label="Primary Language" name="primary_language" value={profile.primary_language} isEditing={isEditing} register={register} errors={errors} />
              </div>
              <div className="col-span-1 md:col-span-2 mt-3 pt-3 border-t border-[#21262d]">
                {isEditing ? (
                  <div className="space-y-1.5 px-1">
                    <Label className="text-xs font-medium text-[#7d8590]">Bio</Label>
                    <textarea 
                      defaultValue={profile.bio || ""}
                      {...register("bio")}
                      rows={3}
                      className="flex w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] placeholder:text-[#7d8590] focus-visible:outline-none focus-visible:border-[#2f81f7] resize-none"
                    />
                  </div>
                ) : (
                  <div className="px-3 py-1">
                    <span className="text-xs font-medium text-[#7d8590] block mb-1">Bio</span>
                    <p className="text-sm text-[#e6edf3] leading-relaxed">{profile.bio || <span className="text-[#7d8590]/50 italic">No bio provided.</span>}</p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* SECTION 2: PROFESSIONAL INFORMATION */}
          <section className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 border-b border-[#21262d] bg-[#161b22] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#7d8590]" />
              <h2 className="text-sm font-semibold text-[#e6edf3]">Professional Information</h2>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
              <div className="space-y-0">
                <Field label="Current Company" name="company" value={profile.company} isEditing={isEditing} register={register} errors={errors} />
                <Field label="Organization" name="organization" value={profile.organization} isEditing={isEditing} register={register} errors={errors} />
              </div>
              <div className="space-y-0">
                <Field label="Designation" name="designation" value={profile.designation} isEditing={isEditing} register={register} errors={errors} />
                <Field label="Primary Role" name="primary_role" value={profile.primary_role} isEditing={isEditing} register={register} errors={errors} />
                <Field label="Years of Experience" name="experience_years" type="number" value={profile.experience_years} isEditing={isEditing} register={register} errors={errors} />
              </div>
            </div>
          </section>

          {/* SECTION 3: TECHNICAL PROFILE */}
          <section className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 border-b border-[#21262d] bg-[#161b22] flex items-center gap-2">
              <TerminalSquare className="w-4 h-4 text-[#7d8590]" />
              <h2 className="text-sm font-semibold text-[#e6edf3]">Technical Profile</h2>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
              <div className="space-y-0">
                <TagField label="Programming Languages" name="tech_stack" isEditing={isEditing} profile={profile} control={control} />
                <TagField label="Frameworks" name="frameworks" isEditing={isEditing} profile={profile} control={control} />
                <TagField label="Databases" name="databases" isEditing={isEditing} profile={profile} control={control} />
                <TagField label="Cloud Platforms" name="cloud_platforms" isEditing={isEditing} profile={profile} control={control} />
                <TagField label="DevOps Tools" name="devops_tools" isEditing={isEditing} profile={profile} control={control} />
              </div>
              <div className="space-y-0">
                <TagField label="AI / ML Technologies" name="ai_ml_technologies" isEditing={isEditing} profile={profile} control={control} />
                <TagField label="Areas of Expertise" name="areas_of_expertise" isEditing={isEditing} profile={profile} control={control} />
                <TagField label="Skills" name="skills" isEditing={isEditing} profile={profile} control={control} />
              </div>
            </div>
          </section>

        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-8">

          {/* SECTION 6: CONNECTED SERVICES */}
          <section className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-[#21262d] bg-[#161b22]">
              <h2 className="text-xs font-semibold text-[#7d8590] uppercase tracking-wider">Connected Services</h2>
            </div>
            <div className="divide-y divide-[#21262d]">
              <div className="p-4 flex items-center justify-between hover:bg-[#21262d]/30 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#21262d] border border-[#30363d] flex items-center justify-center">
                    <Globe className="w-4 h-4 text-[#e6edf3]" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-[#e6edf3]">Google</div>
                    <div className="text-xs text-[#7d8590]">{connected_accounts.google_connected ? "Connected" : "Not connected"}</div>
                  </div>
                </div>
                {connected_accounts.google_connected ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Button variant="outline" size="sm" className="h-7 text-xs bg-[#21262d] border-[#30363d] text-[#e6edf3] hover:bg-[#30363d]">Connect</Button>
                )}
              </div>
              
              {/* GITHUB INTEGRATION */}
              <div className="p-4 flex flex-col gap-4">
                {connected_accounts.github_connected ? (
                  <div className="bg-[#0d1117] border border-[#30363d] rounded-xl overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-4">
                      <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Connected
                      </div>
                    </div>
                    
                    <div className="p-4 pb-0 flex flex-col gap-4 relative z-10">
                      {/* Avatar & Username */}
                      <div className="flex items-center gap-3">
                        {profile.github_avatar_url ? (
                          <img src={profile.github_avatar_url} alt="GitHub Avatar" className="w-12 h-12 rounded-full border-2 border-[#30363d] object-cover" />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#21262d] border-2 border-[#30363d] flex items-center justify-center">
                            <GitHubIcon className="w-6 h-6 text-[#e6edf3]" />
                          </div>
                        )}
                        <div>
                          <div className="text-[#e6edf3] font-medium">GitHub</div>
                          {profile.github_username && (
                            <a 
                              href={profile.github_profile_url || `https://github.com/${profile.github_username}`} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-sm text-[#7d8590] hover:text-[#2f81f7] transition-colors flex items-center gap-1"
                            >
                               @{profile.github_username} <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                      
                      {/* Stats Grid */}
                      <div className="grid grid-cols-2 gap-2 bg-[#161b22] rounded-lg p-3 border border-[#30363d]">
                        <div className="flex flex-col">
                          <span className="text-[10px] uppercase tracking-wider text-[#7d8590] font-medium">Public Repos</span>
                          <span className="text-sm text-[#e6edf3] font-semibold">{profile.github_public_repos ?? "-"}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] uppercase tracking-wider text-[#7d8590] font-medium">Followers</span>
                          <span className="text-sm text-[#e6edf3] font-semibold">{(profile as any).github_followers ?? "-"}</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Action Buttons */}
                    <div className="p-4 flex items-center gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={connectGitHub} 
                        className="flex-1 h-9 bg-[#21262d] border-[#30363d] hover:bg-[#30363d] text-[#e6edf3] font-medium transition-all"
                      >
                        <RefreshCw className="w-3.5 h-3.5 mr-2" /> Refresh
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => disconnectMutation.mutate()} 
                        disabled={disconnectMutation.isPending} 
                        className="flex-1 h-9 bg-rose-500/10 border-rose-500/20 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 font-medium transition-all"
                      >
                        {disconnectMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" /> : <Unlink className="w-3.5 h-3.5 mr-2" />} Disconnect
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-md bg-[#21262d] border border-[#30363d] flex items-center justify-center">
                        <GitHubIcon className="w-4 h-4 text-[#e6edf3]" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-[#e6edf3]">GitHub</div>
                        <div className="text-xs text-[#7d8590]">Not connected</div>
                      </div>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={connectGitHub} 
                      className="h-8 px-3 text-xs bg-[#2f81f7]/15 hover:bg-[#2f81f7]/25 border-[#2f81f7]/30 text-[#2f81f7] flex items-center gap-1.5 font-medium shadow-sm transition-all"
                    >
                      <GitHubIcon className="w-3.5 h-3.5 text-[#2f81f7]" /> Connect GitHub
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* SECTION 5: ACCOUNT INFORMATION */}
          <section className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-[#21262d] bg-[#161b22]">
              <h2 className="text-xs font-semibold text-[#7d8590] uppercase tracking-wider">Account Details</h2>
            </div>
            <div className="p-3 divide-y divide-[#21262d]/60">
              <ReadOnlyField label="User ID" value={<span className="font-mono text-[11px] bg-[#21262d] border border-[#30363d] px-1.5 py-0.5 rounded text-[#e6edf3] truncate max-w-[120px] block">{account.user_id}</span>} />
              <ReadOnlyField label="Account Type" value={<span className="font-medium text-[#e6edf3]">{account.account_type}</span>} />
              <ReadOnlyField label="Auth Method" value={<span className="capitalize text-[#e6edf3]">{account.auth_method}</span>} />
              <ReadOnlyField label="Workspace" value={<span className="text-[#e6edf3]">{account.workspace_name}</span>} />
              <ReadOnlyField label="Role" value={<span className="text-[#e6edf3]">{account.workspace_role}</span>} />
              <ReadOnlyField label="Plan" value={<span className="text-[#e6edf3]">{account.subscription_plan}</span>} />
              <ReadOnlyField label="Last Login" value={account.last_login ? new Date(account.last_login).toLocaleDateString() : "Never"} />
              <ReadOnlyField label="Status" value={
                <span className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-medium">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> {account.account_status}
                </span>
              } />
            </div>
          </section>

          {/* SECTION 4: SOCIAL LINKS */}
          <section className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-[#21262d] bg-[#161b22]">
              <h2 className="text-xs font-semibold text-[#7d8590] uppercase tracking-wider">Social & Links</h2>
            </div>
            <div className="p-3 divide-y divide-[#21262d]/60">
              <Field label="GitHub" name="github_username" value={profile.github_username} isEditing={isEditing} register={register} errors={errors} />
              <Field label="LinkedIn" name="linkedin_url" value={profile.linkedin_url} isEditing={isEditing} register={register} errors={errors} />
              <Field label="Twitter/X" name="twitter_username" value={profile.twitter_username} isEditing={isEditing} register={register} errors={errors} />
              <Field label="Portfolio" name="portfolio_url" value={profile.portfolio_url} isEditing={isEditing} register={register} errors={errors} />
              <Field label="Website" name="website" value={profile.website} isEditing={isEditing} register={register} errors={errors} />
            </div>
          </section>

          {/* SECTION 8: QUICK STATS */}
          <section className="bg-[#161b22] border border-[#30363d] rounded-xl overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-[#21262d] bg-[#161b22]">
              <h2 className="text-xs font-semibold text-[#7d8590] uppercase tracking-wider">Quick Stats</h2>
            </div>
            <div className="divide-y divide-[#21262d]">
              <div className="px-4 py-3 flex justify-between items-center hover:bg-[#21262d]/40 transition-colors">
                <span className="text-xs font-medium text-[#7d8590]">Repositories Connected</span>
                <span className="text-xs font-semibold text-[#e6edf3] bg-[#21262d] border border-[#30363d] px-2 py-0.5 rounded-md">{stats.repositories_connected}</span>
              </div>
              <div className="px-4 py-3 flex justify-between items-center hover:bg-[#21262d]/40 transition-colors">
                <span className="text-xs font-medium text-[#7d8590]">Bugs Assigned</span>
                <span className="text-xs font-semibold text-[#e6edf3] bg-[#21262d] border border-[#30363d] px-2 py-0.5 rounded-md">{stats.bugs_assigned}</span>
              </div>
              <div className="px-4 py-3 flex justify-between items-center hover:bg-[#21262d]/40 transition-colors">
                <span className="text-xs font-medium text-[#7d8590]">AI Recs Received</span>
                <span className="text-xs font-semibold text-[#e6edf3] bg-[#21262d] border border-[#30363d] px-2 py-0.5 rounded-md">{stats.ai_recommendations_received}</span>
              </div>
              <div className="px-4 py-3 flex justify-between items-center hover:bg-[#21262d]/40 transition-colors">
                <span className="text-xs font-medium text-[#7d8590]">Recent Activity</span>
                <span className="text-xs font-semibold text-[#e6edf3] bg-[#21262d] border border-[#30363d] px-2 py-0.5 rounded-md">{stats.recent_activity_count}</span>
              </div>
            </div>
          </section>
          
        </div>
      </div>
    </div>
  );
}
