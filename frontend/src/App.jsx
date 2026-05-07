import { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./hooks/useAuth";
import { UserAuthProvider } from "./hooks/useUserAuth";
import { useTheme } from "./hooks/useTheme";
import { Loader2 } from "lucide-react";
import CookieBanner from "./components/CookieBanner";

// Admin pages
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const SeriesList = lazy(() => import("./pages/admin/SeriesList"));
const SeriesForm = lazy(() => import("./pages/admin/SeriesForm"));
const ChapterList = lazy(() => import("./pages/admin/ChapterList"));
const ChapterForm = lazy(() => import("./pages/admin/ChapterForm"));
const ComicChapterForm = lazy(() => import("./pages/admin/ComicChapterForm"));
const AnimeChapterForm = lazy(() => import("./pages/admin/AnimeChapterForm"));
const ScanModeration = lazy(() => import("./pages/admin/ScanModeration"));
const AdminHome = lazy(() => import("./pages/admin/AdminHome"));
const AdminAccount = lazy(() => import("./pages/admin/AdminAccount"));
const AdminUsersList = lazy(() => import("./pages/admin/AdminUsersList"));
const AdminUserForm = lazy(() => import("./pages/admin/AdminUserForm"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const BulkUpload = lazy(() => import("./pages/admin/BulkUpload"));

// Public/User pages
const NovelReader = lazy(() => import("./pages/reader/NovelReader"));
const MangaReader = lazy(() => import("./pages/reader/MangaReader"));
const AnimeReader = lazy(() => import("./pages/reader/AnimeReader"));
const SeriesDetail = lazy(() => import("./pages/SeriesDetail"));
const Catalog = lazy(() => import("./pages/Catalog"));
const Landing = lazy(() => import("./pages/Landing"));
const LoginUser = lazy(() => import("./pages/auth/LoginUser"));
const RegisterUser = lazy(() => import("./pages/auth/RegisterUser"));
const MyFavorites = lazy(() => import("./pages/MyFavorites"));
const PublicProfile = lazy(() => import("./pages/PublicProfile"));
const ProfileSettings = lazy(() => import("./pages/ProfileSettings"));

// Scan pages
const ScanProfile = lazy(() => import("./pages/ScanProfile"));
const CreateScan = lazy(() => import("./pages/CreateScan"));
const ScanDashboard = lazy(() => import("./pages/ScanDashboard"));
const SubmitScanSeries = lazy(() => import("./pages/SubmitScanSeries"));
const EditScanSeries = lazy(() => import("./pages/EditScanSeries"));
const ScanChapterManager = lazy(() => import("./pages/ScanChapterManager"));

function ThemeWrapper({ children }) {
  useTheme(); // Initializes and syncs theme globally
  return children;
}

function AdminArea() {
  return (
    <AuthProvider>
      <AdminLayout />
    </AuthProvider>
  );
}

function PageLoader() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-[var(--pp-bg)]">
      <Loader2 className="h-10 w-10 animate-spin text-[var(--pp-primary)]" />
    </div>
  );
}

function App() {
  return (
    <UserAuthProvider>
      <ThemeWrapper>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/serie/:slug/:seriesId" element={<SeriesDetail />} />
            <Route path="/novela/:slug/:seriesId/:chapterId" element={<NovelReader />} />
            <Route path="/manga/:slug/:seriesId/:chapterId" element={<MangaReader />} />
            <Route path="/anime/:slug/:seriesId/:chapterId" element={<AnimeReader />} />
            <Route path="/profile/:userId" element={<PublicProfile />} />
            <Route path="/scan/:slug" element={<ScanProfile />} />
            
            <Route path="/login" element={<LoginUser />} />
            <Route path="/register" element={<RegisterUser />} />

            {/* User Protected Routes */}
            <Route path="/favoritos" element={<MyFavorites />} />
            <Route path="/settings/profile" element={<ProfileSettings />} />

            {/* Scan Management */}
            <Route path="/scan/create" element={<CreateScan />} />
            <Route path="/scan/dashboard" element={<ScanDashboard />} />
            <Route path="/scan/dashboard/submit-series" element={<SubmitScanSeries />} />
            <Route path="/scan/dashboard/series/:seriesId/edit" element={<EditScanSeries />} />
            <Route path="/scan/dashboard/series/:seriesId/chapters" element={<ScanChapterManager />} />

            {/* Admin Backoffice */}
            <Route path="/admin" element={<AdminArea />}>
              <Route index element={<AdminHome />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="account" element={<AdminAccount />} />
              
              <Route path="users" element={<AdminUsersList />} />
              <Route path="users/new" element={<AdminUserForm />} />
              <Route path="users/:userId/edit" element={<AdminUserForm />} />

              <Route path="series" element={<SeriesList />} />
              <Route path="series/new" element={<SeriesForm />} />
              <Route path="series/:id/edit" element={<SeriesForm />} />
              
              <Route path="series/:seriesId/chapters" element={<ChapterList />} />
              <Route path="series/:seriesId/chapters/new/novel" element={<ChapterForm />} />
              <Route path="series/:seriesId/chapters/:chapterId/edit/novel" element={<ChapterForm />} />
              <Route path="series/:seriesId/chapters/bulk-upload" element={<BulkUpload />} />
              
              <Route path="series/:seriesId/chapters/new/comic" element={<ComicChapterForm />} />
              <Route path="series/:seriesId/chapters/:chapterId/edit/comic" element={<ComicChapterForm />} />
              
              <Route path="series/:seriesId/chapters/new/anime" element={<AnimeChapterForm />} />
              <Route path="series/:seriesId/chapters/:chapterId/edit/anime" element={<AnimeChapterForm />} />

              <Route path="scans/moderation" element={<ScanModeration />} />
            </Route>
          </Routes>
          <CookieBanner />
        </Suspense>
      </ThemeWrapper>
    </UserAuthProvider>
  );
}

export default App;
