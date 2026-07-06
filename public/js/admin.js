// ===== Add / Edit / Delete interview postings =====

const interviewModal = document.getElementById("interviewModal");
const interviewForm = document.getElementById("interviewForm");
const modalTitle = document.getElementById("modalTitle");
const closeModal = document.getElementById("closeModal");
const deleteInterviewBtn = document.getElementById("deleteInterviewBtn");

addInterviewBtn.addEventListener("click", () => openInterviewForm(null));
closeModal.addEventListener("click", () => interviewModal.classList.add("hidden"));

function openInterviewForm(interview) {
  interviewForm.reset();
  document.getElementById("fId").value = interview?.id || "";
  modalTitle.textContent = interview ? "Edit Interview" : "Add Interview";
  deleteInterviewBtn.classList.toggle("hidden", !interview);

  document.getElementById("fCompany").value = interview?.company || "";
  document.getElementById("fRole").value = interview?.role || "";
  document.getElementById("fDomain").value = interview?.domain || "";
  document.getElementById("fExperience").value = interview?.experience || "";
  document.getElementById("fSalary").value = interview?.salary || "";
  document.getElementById("fSkills").value = (interview?.skills || []).join(", ");
  document.getElementById("fType").value = interview?.type || "Walk-in";
  document.getElementById("fEmployment").value = interview?.employment || "Full-time";
  document.getElementById("fDate").value = interview?.interviewDate || "";
  document.getElementById("fTime").value = interview?.interviewTime || "";
  document.getElementById("fLocation").value = interview?.location || "";
  document.getElementById("fRemote").checked = !!interview?.remote;
  document.getElementById("fVenue").value = interview?.venueOrLink || "";
  document.getElementById("fLastDate").value = interview?.lastDateToApply || "";
  document.getElementById("fApplyLink").value = interview?.applyLink || "";
  document.getElementById("fHrContact").value = interview?.hrContact || "";
  document.getElementById("fSource").value = interview?.sourceWebsite || "";
  document.getElementById("fDescription").value = interview?.description || "";

  interviewModal.classList.remove("hidden");
}

interviewForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return showToast("Sign in first.");

  const id = document.getElementById("fId").value;
  const payload = {
    company: document.getElementById("fCompany").value.trim(),
    role: document.getElementById("fRole").value.trim(),
    domain: document.getElementById("fDomain").value,
    experience: document.getElementById("fExperience").value.trim(),
    salary: document.getElementById("fSalary").value.trim(),
    skills: document.getElementById("fSkills").value.split(",").map(s => s.trim()).filter(Boolean),
    type: document.getElementById("fType").value,
    employment: document.getElementById("fEmployment").value,
    interviewDate: document.getElementById("fDate").value,
    interviewTime: document.getElementById("fTime").value,
    location: document.getElementById("fLocation").value,
    remote: document.getElementById("fRemote").checked,
    venueOrLink: document.getElementById("fVenue").value.trim(),
    lastDateToApply: document.getElementById("fLastDate").value,
    applyLink: document.getElementById("fApplyLink").value.trim(),
    hrContact: document.getElementById("fHrContact").value.trim(),
    sourceWebsite: document.getElementById("fSource").value.trim(),
    description: document.getElementById("fDescription").value.trim(),
    fresher: /fresher/i.test(document.getElementById("fExperience").value),
    postedBy: currentUser.uid,
    postedByName: currentUser.displayName || currentUser.email
  };

  try {
    if (id) {
      await db.collection("interviews").doc(id).update(payload);
      showToast("Interview updated.");
    } else {
      payload.postedDate = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection("interviews").add(payload);
      showToast("Interview added.");
    }
    interviewModal.classList.add("hidden");
  } catch (err) {
    console.error(err);
    showToast("Save failed: " + err.message);
  }
});

deleteInterviewBtn.addEventListener("click", async () => {
  const id = document.getElementById("fId").value;
  if (!id || !confirm("Delete this interview posting?")) return;
  try {
    await db.collection("interviews").doc(id).delete();
    showToast("Interview deleted.");
    interviewModal.classList.add("hidden");
  } catch (err) {
    showToast("Delete failed: " + err.message);
  }
});

// One-time helper: populates Firestore with realistic sample listings so the
// feed isn't empty on a fresh project. Safe to call multiple times manually
// from the browser console: seedSampleData()
async function seedSampleData() {
  if (!currentUser) return showToast("Sign in first.");
  const today = new Date();
  const iso = (d) => d.toISOString().split("T")[0];
  const addDays = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d); };

  const samples = [
    { company: "TCS", role: "Software Engineer", domain: "Software Development", experience: "Fresher", salary: "3.5-4.5 LPA", skills: ["Java", "SQL", "Communication"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(0), interviewTime: "09:30", location: "Hyderabad", remote: false, venueOrLink: "TCS Synergy Park, Gachibowli", lastDateToApply: addDays(3), applyLink: "https://www.tcs.com/careers", hrContact: "hr-hyd@tcs.com", sourceWebsite: "Naukri", description: "Ninja-level recruitment drive for freshers, on-spot offer letters." },
    { company: "Infosys", role: "Python Developer", domain: "Python", experience: "1-3 yrs", salary: "6-9 LPA", skills: ["Python", "Django", "REST APIs"], type: "Online", employment: "Full-time", interviewDate: addDays(1), interviewTime: "11:00", location: "Bengaluru", remote: true, venueOrLink: "https://meet.google.com/infy-python-drive", lastDateToApply: addDays(4), applyLink: "https://www.infosys.com/careers", hrContact: "", sourceWebsite: "LinkedIn", description: "Backend Python role, remote-friendly, virtual interview via Google Meet." },
    { company: "Wipro", role: "ML Engineer", domain: "AI/ML", experience: "2-5 yrs", salary: "10-15 LPA", skills: ["Python", "TensorFlow", "MLOps"], type: "Online", employment: "Full-time", interviewDate: addDays(2), interviewTime: "14:00", location: "Pune", remote: true, venueOrLink: "https://zoom.us/j/wipro-ml", lastDateToApply: addDays(5), applyLink: "https://careers.wipro.com", hrContact: "ml-hiring@wipro.com", sourceWebsite: "Company Site", description: "Building production ML pipelines for retail analytics clients." },
    { company: "Accenture", role: "Data Analyst", domain: "Data Science", experience: "Fresher", salary: "4-6 LPA", skills: ["SQL", "Power BI", "Excel"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(0), interviewTime: "10:00", location: "Chennai", remote: false, venueOrLink: "Accenture ASPIRE Campus, OMR", lastDateToApply: addDays(2), applyLink: "https://www.accenture.com/in-en/careers", hrContact: "", sourceWebsite: "Off-Campus Drive", description: "Off-campus walk-in for 2024/2025 batch graduates." },
    { company: "Cognizant", role: "QA/Test Engineer", domain: "Testing", experience: "0-2 yrs", salary: "3.8-5 LPA", skills: ["Selenium", "Manual Testing", "JIRA"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(3), interviewTime: "09:00", location: "Kolkata", remote: false, venueOrLink: "Cognizant Sector V Office", lastDateToApply: addDays(6), applyLink: "https://careers.cognizant.com", hrContact: "recruit.kol@cognizant.com", sourceWebsite: "Naukri", description: "Manual + automation testing hiring challenge, immediate joiners preferred." },
    { company: "Amazon", role: "DevOps Engineer", domain: "DevOps", experience: "3-6 yrs", salary: "18-25 LPA", skills: ["AWS", "Kubernetes", "Terraform"], type: "Online", employment: "Full-time", interviewDate: addDays(4), interviewTime: "16:00", location: "Remote", remote: true, venueOrLink: "https://chime.aws/amazon-devops", lastDateToApply: addDays(7), applyLink: "https://www.amazon.jobs", hrContact: "", sourceWebsite: "Company Site", description: "Fully remote role supporting AWS infra automation for India ops." },
    { company: "Deloitte", role: "Cloud Consultant", domain: "Cloud", experience: "2-4 yrs", salary: "9-14 LPA", skills: ["Azure", "GCP", "IaC"], type: "Online", employment: "Full-time", interviewDate: addDays(1), interviewTime: "12:30", location: "Mumbai", remote: true, venueOrLink: "https://teams.microsoft.com/deloitte-cloud", lastDateToApply: addDays(4), applyLink: "https://www2.deloitte.com/careers", hrContact: "", sourceWebsite: "LinkedIn", description: "Multi-cloud migration consulting for enterprise clients." },
    { company: "Tech Mahindra", role: "Cybersecurity Analyst", domain: "Cybersecurity", experience: "1-3 yrs", salary: "6-10 LPA", skills: ["SIEM", "Network Security", "SOC"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(2), interviewTime: "10:30", location: "Noida", remote: false, venueOrLink: "Tech Mahindra Sector 62", lastDateToApply: addDays(5), applyLink: "https://careers.techmahindra.com", hrContact: "", sourceWebsite: "Walk-in Drive", description: "SOC analyst walk-in drive, rotational shifts." },
    { company: "Zoho", role: "UI/UX Designer", domain: "UI/UX", experience: "Fresher", salary: "4-7 LPA", skills: ["Figma", "Design Systems", "Prototyping"], type: "Online", employment: "Internship", interviewDate: addDays(5), interviewTime: "15:00", location: "Chennai", remote: true, venueOrLink: "https://meet.google.com/zoho-uiux", lastDateToApply: addDays(8), applyLink: "https://www.zoho.com/careers", hrContact: "", sourceWebsite: "Company Site", description: "Design internship with PPO opportunity for strong performers." },
    { company: "Byju's", role: "Digital Marketing Executive", domain: "Digital Marketing", experience: "0-2 yrs", salary: "3.5-5 LPA", skills: ["SEO", "Google Ads", "Content Strategy"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(0), interviewTime: "11:30", location: "Bengaluru", remote: false, venueOrLink: "Byju's HQ, Iblur", lastDateToApply: addDays(3), applyLink: "https://byjus.com/careers", hrContact: "", sourceWebsite: "Naukri", description: "Growth marketing hiring challenge, on-spot offers for top performers." },
    { company: "HDFC Bank", role: "HR Executive", domain: "HR", experience: "1-4 yrs", salary: "4-6 LPA", skills: ["Recruitment", "Onboarding", "HRIS"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(1), interviewTime: "10:00", location: "Ahmedabad", remote: false, venueOrLink: "HDFC Bank Corporate Office", lastDateToApply: addDays(4), applyLink: "https://www.hdfcbank.com/careers", hrContact: "hr-ahd@hdfcbank.com", sourceWebsite: "Company Site", description: "HR generalist role for retail banking division." },
    { company: "ICICI Bank", role: "Financial Analyst", domain: "Finance", experience: "2-5 yrs", salary: "8-12 LPA", skills: ["Financial Modeling", "Excel", "Risk Analysis"], type: "Online", employment: "Full-time", interviewDate: addDays(3), interviewTime: "13:00", location: "Mumbai", remote: false, venueOrLink: "https://meet.google.com/icici-fin", lastDateToApply: addDays(6), applyLink: "https://www.icicibank.com/careers", hrContact: "", sourceWebsite: "LinkedIn", description: "Corporate finance analyst role supporting treasury operations." },
    { company: "L&T", role: "Mechanical Design Engineer", domain: "Mechanical", experience: "0-3 yrs", salary: "4-6 LPA", skills: ["AutoCAD", "SolidWorks", "GD&T"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(2), interviewTime: "09:00", location: "Vijayawada", remote: false, venueOrLink: "L&T Construction Campus", lastDateToApply: addDays(5), applyLink: "https://www.larsentoubro.com/careers", hrContact: "", sourceWebsite: "Campus Drive", description: "Campus + off-campus drive for mechanical engineering graduates." },
    { company: "Shapoorji Pallonji", role: "Civil Site Engineer", domain: "Civil", experience: "Fresher", salary: "3-4.5 LPA", skills: ["AutoCAD", "Site Supervision", "MS Project"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(4), interviewTime: "09:30", location: "Visakhapatnam", remote: false, venueOrLink: "Project Site Office, Vizag", lastDateToApply: addDays(7), applyLink: "https://www.shapoorji.com/careers", hrContact: "", sourceWebsite: "Off-Campus Drive", description: "Site engineer hiring for upcoming infrastructure project." },
    { company: "Siemens", role: "Electrical Engineer", domain: "Electrical", experience: "1-3 yrs", salary: "5-8 LPA", skills: ["PLC", "SCADA", "Circuit Design"], type: "Online", employment: "Full-time", interviewDate: addDays(5), interviewTime: "11:00", location: "Gurugram", remote: true, venueOrLink: "https://teams.microsoft.com/siemens-ee", lastDateToApply: addDays(8), applyLink: "https://www.siemens.com/careers", hrContact: "", sourceWebsite: "Company Site", description: "Automation engineering role for industrial clients." },
    { company: "Apollo Hospitals", role: "Healthcare Coordinator", domain: "Healthcare", experience: "0-2 yrs", salary: "3-5 LPA", skills: ["Patient Care", "MS Office", "Coordination"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(1), interviewTime: "10:00", location: "Kochi", remote: false, venueOrLink: "Apollo Hospitals, Kochi", lastDateToApply: addDays(4), applyLink: "https://www.apollohospitals.com/careers", hrContact: "", sourceWebsite: "Walk-in Drive", description: "Front-desk & patient coordination hiring drive." },
    { company: "Teleperformance", role: "BPO Customer Support", domain: "BPO", experience: "Fresher", salary: "2.2-3.5 LPA", skills: ["Communication", "Typing", "CRM"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(0), interviewTime: "09:00", location: "Noida", remote: false, venueOrLink: "Teleperformance Sector 132", lastDateToApply: addDays(2), applyLink: "https://www.teleperformance.com/careers", hrContact: "", sourceWebsite: "Walk-in Drive", description: "Voice process hiring, day & night shifts available, freshers welcome." },
    { company: "Reliance Retail", role: "Sales Executive", domain: "Sales", experience: "0-3 yrs", salary: "2.5-4 LPA", skills: ["Negotiation", "CRM", "Target Achievement"], type: "Walk-in", employment: "Full-time", interviewDate: addDays(2), interviewTime: "10:00", location: "Delhi", remote: false, venueOrLink: "Reliance Retail Regional Office", lastDateToApply: addDays(5), applyLink: "https://www.ril.com/careers", hrContact: "", sourceWebsite: "Naukri", description: "Retail sales hiring challenge with incentive-based pay." },
    { company: "Startup Nest", role: "Full Stack Intern", domain: "Software Development", experience: "Fresher", salary: "15k-25k/month stipend", skills: ["React", "Node.js", "MongoDB"], type: "Online", employment: "Internship", interviewDate: addDays(3), interviewTime: "17:00", location: "Remote", remote: true, venueOrLink: "https://meet.google.com/startup-nest-intern", lastDateToApply: addDays(6), applyLink: "https://internshala.com", hrContact: "", sourceWebsite: "Internshala", description: "3-month internship with PPO for MERN stack developers." },
    { company: "Google (via Kelly Services)", role: "Cloud Support Associate", domain: "Cloud", experience: "1-2 yrs", salary: "8-11 LPA", skills: ["GCP", "Linux", "Troubleshooting"], type: "Online", employment: "Full-time", interviewDate: addDays(6), interviewTime: "14:30", location: "Hyderabad", remote: true, venueOrLink: "https://meet.google.com/gcp-support-hyd", lastDateToApply: addDays(9), applyLink: "https://careers.google.com", hrContact: "", sourceWebsite: "Company Site", description: "Contract-to-hire GCP support role via staffing partner." },
    { company: "Sarvam AI", role: "Gen AI Engineer", domain: "Gen AI", experience: "1-4 yrs", salary: "12-20 LPA", skills: ["LLMs", "Prompt Engineering", "RAG", "Python"], type: "Online", employment: "Full-time", interviewDate: addDays(2), interviewTime: "15:30", location: "Bengaluru", remote: true, venueOrLink: "https://meet.google.com/sarvam-genai", lastDateToApply: addDays(5), applyLink: "https://www.sarvam.ai/careers", hrContact: "", sourceWebsite: "LinkedIn", description: "Building LLM-powered products for Indic languages, RAG pipeline experience preferred." },
    { company: "Fractal Analytics", role: "Agentic AI Developer", domain: "Agentic AI", experience: "2-5 yrs", salary: "15-24 LPA", skills: ["LangChain", "LangGraph", "Multi-agent Systems", "Python"], type: "Online", employment: "Full-time", interviewDate: addDays(4), interviewTime: "11:30", location: "Remote", remote: true, venueOrLink: "https://teams.microsoft.com/fractal-agentic-ai", lastDateToApply: addDays(7), applyLink: "https://fractal.ai/careers", hrContact: "", sourceWebsite: "Company Site", description: "Designing autonomous multi-agent workflows for enterprise automation clients." }
  ];

  const batch = db.batch();
  samples.forEach((s) => {
    const ref = db.collection("interviews").doc();
    batch.set(ref, { ...s, postedBy: currentUser.uid, postedByName: currentUser.displayName || currentUser.email, postedDate: firebase.firestore.FieldValue.serverTimestamp(), fresher: /fresher/i.test(s.experience) });
  });
  await batch.commit();
  showToast(`Seeded ${samples.length} sample interviews.`);
}
window.seedSampleData = seedSampleData;

const seedDataBtn = document.getElementById("seedDataBtn");
seedDataBtn.addEventListener("click", () => {
  if (confirm("Add ~20 sample interview listings to Firestore?")) seedSampleData();
});
