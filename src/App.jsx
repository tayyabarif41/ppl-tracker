import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Anchor,
  AppShell,
  Badge,
  Box,
  Button,
  Card,
  Center,
  Container,
  Divider,
  Group,
  Image,
  Loader,
  Paper,
  PasswordInput,
  Progress,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from "@mantine/core";
import {
  IconArrowRight,
  IconCheck,
  IconCircleCheck,
  IconLogout,
  IconPlayerPlay,
  IconRefresh,
  IconShieldCheck,
  IconUser,
} from "@tabler/icons-react";
import { doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import {
  auth,
  authPersistence,
  createUserWithEmailAndPassword,
  db,
  signInWithEmailAndPassword,
  signOut,
} from "./firebase";

const DAYS = [
  { label: "Mon", kind: "Push", color: "brand" },
  { label: "Tue", kind: "Pull", color: "brand" },
  { label: "Wed", kind: "Legs", color: "brand" },
  { label: "Thu", kind: "Push", color: "brand" },
  { label: "Fri", kind: "Pull", color: "brand" },
];
const EXERCISES = {
  Push: [
    ["Bench Press", "4 × 6–10", "bench press proper form"],
    ["Overhead Press", "3 × 8–10", "overhead press proper form"],
    [
      "Incline Dumbbell Press",
      "3 × 10–12",
      "incline dumbbell press proper form",
    ],
    ["Lateral Raises", "3 × 12–15", "lateral raise proper form"],
    ["Triceps Pushdown", "3 × 12–15", "triceps pushdown proper form"],
  ],
  Pull: [
    ["Deadlift", "3 × 5–8", "deadlift proper form"],
    ["Barbell / DB Row", "4 × 8–10", "barbell dumbbell row proper form"],
    ["Pull-ups / Lat Pulldown", "3 × 8–12", "pull up lat pulldown proper form"],
    ["Face Pulls", "3 × 15", "face pull proper form"],
    [
      "Barbell / DB Curl",
      "3 × 10–12",
      "barbell dumbbell bicep curl proper form",
    ],
  ],
  Legs: [
    ["Squat", "4 × 6–10", "barbell squat proper form"],
    ["Romanian Deadlift", "3 × 8–10", "romanian deadlift proper form"],
    ["Leg Press", "3 × 10–12", "leg press proper form"],
    ["Leg Curl", "3 × 12", "leg curl proper form"],
    ["Calf Raises", "4 × 15", "standing calf raise proper form"],
  ],
};
const ERROR_MESSAGES = {
  "auth/invalid-email": "That email address does not look right.",
  "auth/missing-password": "Enter a password.",
  "auth/weak-password": "Password needs at least 6 characters.",
  "auth/email-already-in-use": "An account already exists for that email.",
  "auth/invalid-credential": "Incorrect email or password.",
  "auth/wrong-password": "Incorrect email or password.",
  "auth/user-not-found": "No account found for that email.",
  "auth/too-many-requests": "Too many attempts. Try again later.",
  "auth/network-request-failed": "Network error. Check your connection.",
};

function messageFor(error) {
  return (
    ERROR_MESSAGES[error.code] ||
    (error.message || "Something went wrong.")
      .replace("Firebase: ", "")
      .replace(/\s*\([^)]*\)\.?$/, "")
  );
}
function makeSessionId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
}
function dateKey(date) {
  return date.toISOString().slice(0, 10);
}
function getWeeks() {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = monday.getDay();
  monday.setDate(monday.getDate() + (day === 0 ? -6 : 1 - day));
  return Array.from({ length: 26 }, (_, weekIndex) => {
    const weekMonday = new Date(monday);
    weekMonday.setDate(monday.getDate() + weekIndex * 7);
    return {
      number: weekIndex + 1,
      days: DAYS.map((dayInfo, dayIndex) => {
        const date = new Date(weekMonday);
        date.setDate(weekMonday.getDate() + dayIndex);
        return { ...dayInfo, date, key: dateKey(date) };
      }),
    };
  });
}

function LoadingScreen({ label = "Checking your session" }) {
  return (
    <Center className="loading-screen">
      <Stack align="center" gap="sm">
        <Loader color="yellow" size="md" />
        <Text c="dimmed" size="sm">
          {label}...
        </Text>
      </Stack>
    </Center>
  );
}
function AuthScreen({ onError }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Enter both your email and password.");
      return;
    }

    setBusy(true);

    try {
      await authPersistence;

      if (mode === "create") {
        await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );
      } else {
        await signInWithEmailAndPassword(
          auth,
          email,
          password,
        );
      }
    } catch (authError) {
      setError(messageFor(authError));
      onError?.(authError);
    } finally {
      setBusy(false);
    }
  };

  const isCreate = mode === "create";

  return (
    <Box className="auth-page">
      <Container
        size="lg"
        className="auth-container"
      >
        <Box className="auth-shell">
          {/* Desktop visual / mobile compact header */}
          <Box className="auth-visual">
            <Image
              src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1400&q=85"
              alt="Athlete training with weights in a modern gym"
              className="auth-visual-image"
            />

            <Box className="auth-visual-overlay" />

            <Box className="auth-mobile-brand">
              <ThemeIcon
                variant="outline"
                color="yellow"
                size={42}
                radius="md"
              >
                <Text
                  size="sm"
                  fw={900}
                >
                  LL
                </Text>
              </ThemeIcon>

              <Box>
                <Text
                  fw={800}
                  tt="uppercase"
                  lts={1.5}
                >
                  Lift Ledger
                </Text>

                <Text
                  size="xs"
                  c="gray.5"
                >
                  Train with intention
                </Text>
              </Box>
            </Box>

            <Stack
              className="auth-visual-copy"
              justify="flex-end"
            >
              <Badge
                variant="outline"
                color="yellow"
                size="sm"
                w="fit-content"
              >
                TRAIN WITH INTENTION
              </Badge>

              <Title order={1}>
                Build the
                <br />
                <Text
                  span
                  c="yellow.4"
                >
                  habit.
                </Text>
              </Title>

              <Text
                maw={330}
                c="gray.3"
              >
                One simple log for every rep, session,
                and small win.
              </Text>

              <Group
                gap="xl"
                className="visual-stats"
              >
                <Box>
                  <Text
                    fw={800}
                    size="xl"
                  >
                    26
                  </Text>

                  <Text
                    size="xs"
                    tt="uppercase"
                    c="gray.5"
                  >
                    weeks
                  </Text>
                </Box>

                <Box>
                  <Text
                    fw={800}
                    size="xl"
                  >
                    5
                  </Text>

                  <Text
                    size="xs"
                    tt="uppercase"
                    c="gray.5"
                  >
                    days / week
                  </Text>
                </Box>
              </Group>
            </Stack>
          </Box>

          {/* Login form */}
          <Paper
            className="auth-form"
            radius={0}
          >
            <Stack
              gap="xl"
              className="auth-form-inner"
            >
              <Box>
                <Text
                  size="xs"
                  tt="uppercase"
                  fw={800}
                  c="dimmed"
                  lts={1.5}
                >
                  {isCreate
                    ? "Start training"
                    : "Welcome back"}
                </Text>

                <Title
                  order={2}
                  mt={6}
                >
                  {isCreate
                    ? "Create your account"
                    : "Ready to train?"}
                </Title>

                <Text
                  c="dimmed"
                  size="sm"
                  mt="xs"
                >
                  {isCreate
                    ? "Set up your account and start tracking your progress."
                    : "Sign in to pick up where you left off."}
                </Text>
              </Box>

              <form onSubmit={submit}>
                <Stack gap="md">
                  <TextInput
                    label="Email address"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) =>
                      setEmail(
                        event.currentTarget.value,
                      )
                    }
                    autoComplete="email"
                    size="md"
                    radius="md"
                    required
                  />

                  <PasswordInput
                    label="Password"
                    placeholder={
                      isCreate
                        ? "At least 6 characters"
                        : "Your password"
                    }
                    value={password}
                    onChange={(event) =>
                      setPassword(
                        event.currentTarget.value,
                      )
                    }
                    autoComplete={
                      isCreate
                        ? "new-password"
                        : "current-password"
                    }
                    size="md"
                    radius="md"
                    required
                  />

                  <Button
                    type="submit"
                    fullWidth
                    color="yellow"
                    c="dark"
                    size="md"
                    radius="md"
                    loading={busy}
                    rightSection={
                      !busy && (
                        <IconArrowRight
                          size={17}
                        />
                      )
                    }
                  >
                    {isCreate
                      ? "Create account"
                      : "Sign in"}
                  </Button>
                </Stack>
              </form>

              {error && (
                <Alert
                  color="red"
                  variant="light"
                  radius="md"
                  title="Something went wrong"
                >
                  {error}
                </Alert>
              )}

              <Divider
                label="or"
                labelPosition="center"
              />

              <Button
                variant="subtle"
                color="gray"
                size="md"
                radius="md"
                onClick={() => {
                  setMode(
                    isCreate
                      ? "signin"
                      : "create",
                  );
                  setError("");
                }}
              >
                {isCreate
                  ? "Already have an account? Sign in"
                  : "New here? Create an account"}
              </Button>

              <Group
                gap="xs"
                c="dimmed"
                justify="center"
                wrap="nowrap"
              >
                <IconShieldCheck
                  size={15}
                  style={{
                    flexShrink: 0,
                  }}
                />

                <Text
                  size="xs"
                  ta="center"
                >
                  Securely synced across your devices
                </Text>
              </Group>
            </Stack>
          </Paper>
        </Box>
      </Container>
    </Box>
  );
}


function ExerciseTable({ kind }) {
  return (
    <Table verticalSpacing="md" highlightOnHover className="exercise-table">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Exercise</Table.Th>
          <Table.Th ta="right">Sets × reps</Table.Th>
          <Table.Th w={60} ta="center">
            Video
          </Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {EXERCISES[kind].map(([name, reps, query]) => (
          <Table.Tr key={name}>
            <Table.Td fw={600}>{name}</Table.Td>
            <Table.Td ta="right" ff="monospace" c="dimmed">
              {reps}
            </Table.Td>
            <Table.Td ta="center">
              <Anchor
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Watch ${name} form video`}
              >
                <ThemeIcon variant="light" color="yellow" radius="xl" size="sm">
                  <IconPlayerPlay size={12} />
                </ThemeIcon>
              </Anchor>
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}
const EMPTY_PROFILE = { name: "", age: "", weight: "", height: "", race: "", country: "", phone: "", gender: "" };

function ProfileScreen({ user, initialProfile, firstLogin, onSaved, onBack, onLogout }) {
  const [profile, setProfile] = useState({ ...EMPTY_PROFILE, ...initialProfile });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = (field, value) => setProfile((current) => ({ ...current, [field]: value ?? "" }));
  const saveProfile = async (event) => {
    event.preventDefault();
    setError("");
    if (!profile.name || !profile.age || !profile.weight || !profile.height || !profile.country || !profile.gender) {
      setError("Please complete all required fields.");
      return;
    }
    setBusy(true);
    try {
      await setDoc(doc(db, "profiles", user.uid), { ...profile, updatedAt: new Date().toISOString() });
      onSaved({ ...profile });
    } catch (saveError) {
      setError(`Your profile could not be saved. ${messageFor(saveError)}`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Box className="profile-page">
      <Container size="sm">
        <Paper className="profile-card" withBorder radius="lg" p={{ base: "lg", sm: "xl" }}>
          <Group justify="space-between" mb="xl">
            <Group gap="sm"><ThemeIcon color="yellow" variant="filled" size="lg"><IconUser size={20} /></ThemeIcon><Box><Text size="xs" tt="uppercase" c="dimmed" fw={700}>Lift Ledger</Text><Title order={2}>{firstLogin ? "Set up your profile" : "Your profile"}</Title></Box></Group>
            {!firstLogin && <Button variant="subtle" color="gray" onClick={onBack}>Back</Button>}
          </Group>
          <Text c="dimmed" size="sm" mb="xl">{firstLogin ? "Tell us a little about yourself to personalize your training space." : "Keep your personal information up to date."}</Text>
          <form onSubmit={saveProfile}><Stack gap="md">
            <TextInput label="Full name" placeholder="Alex Johnson" value={profile.name} onChange={(event) => update("name", event.currentTarget.value)} required />
            <SimpleGrid cols={{ base: 1, sm: 2 }}><NumberInput label="Age" placeholder="25" min={13} max={120} value={profile.age} onChange={(value) => update("age", value)} required /><Select label="Gender" placeholder="Select gender" data={["Male", "Female", "Other", "Prefer not to say"]} value={profile.gender} onChange={(value) => update("gender", value)} required /></SimpleGrid>
            <SimpleGrid cols={{ base: 1, sm: 2 }}><NumberInput label="Weight (kg)" placeholder="75" min={1} max={500} value={profile.weight} onChange={(value) => update("weight", value)} required /><NumberInput label="Height (cm)" placeholder="180" min={50} max={250} value={profile.height} onChange={(value) => update("height", value)} required /></SimpleGrid>
            <TextInput label="Race / ethnicity" placeholder="Optional" value={profile.race} onChange={(event) => update("race", event.currentTarget.value)} />
            <SimpleGrid cols={{ base: 1, sm: 2 }}><TextInput label="Country" placeholder="Pakistan" value={profile.country} onChange={(event) => update("country", event.currentTarget.value)} required /><TextInput label="Phone number" placeholder="Optional" type="tel" value={profile.phone} onChange={(event) => update("phone", event.currentTarget.value)} /></SimpleGrid>
            {error && <Alert color="red" title="Could not save profile">{error}</Alert>}
            <Button type="submit" color="yellow" c="dark" loading={busy} fullWidth>{firstLogin ? "Save and continue" : "Save changes"}</Button>
          </Stack></form>
          {firstLogin && <Button mt="sm" variant="subtle" color="gray" fullWidth onClick={onLogout}>Sign out</Button>}
        </Paper>
      </Container>
    </Box>
  );
}
function Dashboard({ user, profile, onProfile, onLogout }) {
  const weeks = useMemo(getWeeks, []);
  const [activeKind, setActiveKind] = useState("Push");
  const [logData, setLogData] = useState({});
  const [error, setError] = useState("");
  const todayKey = dateKey(new Date());
  const loadLog = async () => {
    try {
      const snapshot = await getDoc(doc(db, "logs", user.uid));
      setLogData(snapshot.exists() ? snapshot.data().entries || {} : {});
    } catch (loadError) {
      setError(
        `Your workout log could not be loaded. ${messageFor(loadError)}`,
      );
    }
  };
  useEffect(() => {
    loadLog();
  }, [user.uid]);
  const saveLog = async (nextLog) => {
    setLogData(nextLog);
    try {
      await setDoc(doc(db, "logs", user.uid), {
        entries: nextLog,
        updatedAt: new Date().toISOString(),
      });
    } catch (saveError) {
      setError(`Your change could not be saved. ${messageFor(saveError)}`);
    }
  };
  const toggleDay = (key) => {
    const day = weeks.flatMap((week) => week.days).find((item) => item.key === key);
    if (!day || day.date > new Date()) return;
    const nextLog = { ...logData };
    if (nextLog[key]) delete nextLog[key];
    else nextLog[key] = true;
    saveLog(nextLog);
  };
  const total = Object.keys(logData).length;
  const currentWeek = weeks.find((week) =>
    week.days.some((day) => day.key === todayKey),
  );
  const todayWorkout = currentWeek?.days.find((day) => day.key === todayKey);
  const todayFocus = todayWorkout?.kind || "Recovery";
  useEffect(() => {
    if (todayWorkout) setActiveKind(todayWorkout.kind);
  }, [todayWorkout?.kind]);
  const streak = [...weeks.flatMap((week) => week.days)]
    .filter((day) => day.date <= new Date())
    .reverse()
    .reduce(
      (count, day) =>
        count && logData[day.key] ? count + 1 : logData[day.key] ? 1 : 0,
      0,
    );
  const logToday = async () => {
    if (
      !todayWorkout ||
      logData[todayKey] ||
      !window.confirm(
        `Have you completed today's ${todayFocus.toLowerCase()} work?`,
      )
    )
      return;
    await saveLog({ ...logData, [todayKey]: true });
  };
  return (
    <AppShell header={{ height: 72 }} className="dashboard">
      <AppShell.Header>
        <Container size="lg" h="100%">
          <Group justify="space-between" h="100%">
            <Anchor href="#top" underline="never" c="gray.1">
              <Group gap="sm">
                <ThemeIcon variant="outline" color="yellow" size="md">
                  <Text size="xs" fw={800}>
                    LL
                  </Text>
                </ThemeIcon>
                <Text fw={700} tt="uppercase" lts={1}>
                  Lift Ledger
                </Text>
              </Group>
            </Anchor>
            <Button
              variant="subtle"
              color="gray"
              leftSection={<IconUser size={16} />}
              onClick={onProfile}
            >
              Profile
            </Button>
            <Button
              variant="subtle"
              color="gray"
              leftSection={<IconLogout size={16} />}
              onClick={onLogout}
            >
              Sign out
            </Button>
          </Group>
        </Container>
      </AppShell.Header>
      <AppShell.Main>
        <Box className="dashboard-hero" id="top">
          <Container size="lg">
            <Text size="xs" tt="uppercase" fw={700} c="yellow.4" lts={1.5}>
              Your training dashboard · 6 month program
            </Text>
            <Title order={1} mt="sm">
              Push{" "}
              <Text span c="yellow.4">
                ·
              </Text>{" "}
              Pull{" "}
              <Text span c="yellow.4">
                ·
              </Text>{" "}
              Legs
            </Title>
            <Text c="gray.5" mt="sm">
              Consistency compounds. Log today's work and keep building.
            </Text>
          </Container>
        </Box>
        <Container size="lg" py="xl">
          <Stack gap="xl">
            {error && (
              <Alert
                className="black-alert"
                color="red"
                title="Something needs attention"
                withCloseButton
                onClose={() => setError("")}
              >
                {error}
              </Alert>
            )}
            <Group justify="space-between" align="end">
              <Box>
                <Group gap="xs">
                  <Badge
                    className="black-label"
                    color="yellow"
                    variant="light"
                    leftSection={<IconCircleCheck size={12} />}
                  >
                    Program in progress
                  </Badge>
                  <Text className="black-label" size="sm" c="dimmed">
                    Week {currentWeek?.number || 1} of 26
                  </Text>
                </Group>
                <Title className="black-label" order={3} mt="xs">
                  Make today count:{" "}
                  <Text span c="yellow.4">
                    {todayFocus}
                  </Text>
                </Title>
                <Button
                  className="today-action"
                  size="sm"
                  color="yellow"
                  variant={logData[todayKey] ? "light" : "filled"}
                  leftSection={logData[todayKey] ? <IconCheck size={15} /> : <IconCircleCheck size={15} />}
                  onClick={logToday}
                  disabled={!todayWorkout || !!logData[todayKey]}
                  mt="sm"
                >
                  {logData[todayKey] ? "Today logged" : `Log today's ${todayFocus.toLowerCase()}`}
                </Button>
              </Box>
              <Text size="sm" c="dimmed">
                {total}/130 sessions logged
              </Text>
            </Group>
            <SimpleGrid cols={{ base: 2, sm: 5 }} spacing="sm">
              {DAYS.map((day) => (
                <Card
                  key={day.label}
                  padding="md"
                  radius="md"
                  withBorder
                  className={`day-card ${todayWorkout?.label === day.label ? "today-card" : ""}`}
                >
                  <Group justify="space-between" align="flex-start">
                    <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
                      {day.label}
                    </Text>
                    {todayWorkout?.label === day.label && (
                      <Badge color="yellow" size="xs">
                        Today
                      </Badge>
                    )}
                  </Group>
                  <Text fw={700} mt={4} c="yellow.4">
                    {day.kind}
                  </Text>
                </Card>
              ))}
            </SimpleGrid>
            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
              <StatCard label="Sessions logged" value={total} />
              <StatCard
                label="Program complete"
                value={`${Math.round((total / 130) * 100)}%`}
                progress={(total / 130) * 100}
              />
              <StatCard label="Current streak" value={streak} suffix=" days" />
            </SimpleGrid>
            <Box>
              <Title className="black-label" order={2} mb="md">
                The lifts
              </Title>
              <Tabs
                value={activeKind}
                onChange={(value) => value && setActiveKind(value)}
                color="yellow"
              >
                <Tabs.List>
                  {Object.keys(EXERCISES).map((kind) => (
                    <Tabs.Tab key={kind} value={kind}>
                      {kind}
                    </Tabs.Tab>
                  ))}
                </Tabs.List>
                {Object.keys(EXERCISES).map((kind) => (
                  <Tabs.Panel key={kind} value={kind} pt="md">
                    <Card
                      withBorder
                      radius="md"
                      padding={0}
                      className="table-card"
                    >
                      <ExerciseTable kind={kind} />
                    </Card>
                  </Tabs.Panel>
                ))}
              </Tabs>
            </Box>
            <Box>
              <Title className="black-label" order={2} mb="md">
                Training log
              </Title>
              <Card withBorder radius="md" padding="md" className="log-card">
                <Group gap="xs" mb="sm">
                  <IconCheck size={16} color="var(--mantine-color-yellow-4)" />
                  <Text size="sm" c="dimmed">
                    Tap a day to mark the session complete.
                  </Text>
                </Group>
                <Box className="log-grid">
                  <div className="log-grid-header">
                    <Text size="xs" c="dimmed">
                      Week
                    </Text>
                    {DAYS.map((day) => (
                      <Text key={day.label} size="xs" c="dimmed" ta="center">
                        {day.label}
                      </Text>
                    ))}
                  </div>
                  {weeks.map((week) => (
                    <div
                      className={`log-grid-row ${week.number === currentWeek?.number ? "current" : ""}`}
                      key={week.number}
                    >
                      <Text size="xs" c="dimmed">
                        <b>W{week.number}</b>
                        <br />
                        {week.days[0].date.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </Text>
                      {week.days.map((day) => (
                        <Center key={day.key}>
                          <Button
                            className="log-dot"
                            variant={logData[day.key] ? "filled" : "light"}
                            color="yellow"
                            onClick={() => toggleDay(day.key)}
                            disabled={day.date > new Date()}
                            aria-label={`Mark ${day.kind} ${day.key} ${logData[day.key] ? "incomplete" : "complete"}`}
                          >
                            {logData[day.key] ? <IconCheck size={15} stroke={3} /> : ""}
                          </Button>
                        </Center>
                      ))}
                    </div>
                  ))}
                </Box>
              </Card>
            </Box>
          </Stack>
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
function StatCard({ label, value, progress, suffix = "" }) {
  return (
    <Card withBorder radius="md" padding="lg" className="stat-card">
      <Text size="xs" tt="uppercase" c="dimmed" fw={700}>
        {label}
      </Text>
      <Group justify="space-between" align="end" mt="xs">
        <Text fz={32} fw={800}>
          {value}
          <Text span size="sm" c="dimmed">
            {suffix}
          </Text>
        </Text>
        {progress !== undefined && (
          <Text size="xs" c="dimmed">
            of 130
          </Text>
        )}
      </Group>
      {progress !== undefined && (
        <Progress value={progress} color="yellow" size="xs" mt="sm" />
      )}
    </Card>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [profile, setProfile] = useState(undefined);
  const [profileEditing, setProfileEditing] = useState(false);
  const [fatalError, setFatalError] = useState("");
  useEffect(() => {
    let unsubscribe;
    authPersistence
      .then(() => {
        unsubscribe = onAuthStateChanged(auth, setUser);
      })
      .catch((error) => setFatalError(messageFor(error)));
    return () => unsubscribe?.();
  }, []);
  useEffect(() => {
    if (!user) {
      setProfile(undefined);
      setProfileEditing(false);
      return undefined;
    }
    let active = true;
    getDoc(doc(db, "profiles", user.uid))
      .then((snapshot) => {
        if (active) setProfile(snapshot.exists() ? snapshot.data() : null);
      })
      .catch((error) => {
        if (active) setFatalError(`Could not load your profile. ${messageFor(error)}`);
      });
    return () => { active = false; };
  }, [user?.uid]);
  useEffect(() => {
    if (!user) return undefined;
    const sessionRef = doc(db, "sessions", user.uid);
    const sessionId = makeSessionId();
    let active = true;
    setDoc(sessionRef, {
      sessionId,
      updatedAt: new Date().toISOString(),
    }).catch((error) =>
      setFatalError(`Could not start your session. ${messageFor(error)}`),
    );
    const unsubscribe = onSnapshot(
      sessionRef,
      async (snapshot) => {
        if (
          active &&
          snapshot.exists() &&
          snapshot.data().sessionId !== sessionId
        ) {
          active = false;
          await signOut(auth);
          setFatalError("This account was opened on another device.");
        }
      },
      (error) =>
        setFatalError(
          `Your session could not be monitored. ${messageFor(error)}`,
        ),
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [user?.uid]);
  if (fatalError && user === undefined)
    return (
      <>
        <LoadingScreen />
        <Alert className="fatal-alert" color="red" title="Unable to start">
          {fatalError}
        </Alert>
      </>
    );
  if (user === undefined) return <LoadingScreen />;
  if (!user) return <AuthScreen onError={() => setFatalError("")} />;
  if (profile === undefined) return <LoadingScreen label="Loading your profile" />;
  if (profile === null || profileEditing) {
    return (
      <ProfileScreen
        user={user}
        initialProfile={profile || EMPTY_PROFILE}
        firstLogin={profile === null}
        onSaved={(savedProfile) => { setProfile(savedProfile); setProfileEditing(false); }}
        onBack={() => setProfileEditing(false)}
        onLogout={() => signOut(auth).catch((error) => setFatalError(messageFor(error)))}
      />
    );
  }
  return (
    <Dashboard
      user={user}
      profile={profile}
      onProfile={() => setProfileEditing(true)}
      onLogout={() =>
        signOut(auth).catch((error) => setFatalError(messageFor(error)))
      }
    />
  );
}
