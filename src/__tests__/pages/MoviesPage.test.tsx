import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { MoviesPage } from "@/pages/movies/MoviesPage";
import { moviesApi } from "@/api";

vi.mock("@/api", () => ({
  moviesApi: {
    list: vi.fn(),
  },
}));

const mockMoviesApi = vi.mocked(moviesApi);

const mockMovie = (overrides = {}) => ({
  movieId: "MOV-001",
  title: "Inception",
  description: "A mind-bending thriller",
  genre: ["Sci-Fi", "Thriller"],
  language: ["English", "Hindi"],
  duration: 148,
  rating: "UA" as const,
  director: "Christopher Nolan",
  cast: ["Leonardo DiCaprio"],
  releaseDate: "2010-07-16",
  isActive: true,
  ...overrides,
});

const mockResponse = (movies = [mockMovie()], total = 1) => ({
  data: movies,
  total,
  page: 1,
  pages: 1,
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function renderMoviesPage(initialUrl = "/movies") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialUrl]}>
        <Routes>
          <Route path="/movies" element={<MoviesPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  mockMoviesApi.list.mockResolvedValue(mockResponse());
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("MoviesPage — rendering", () => {
  it("shows loading skeletons initially", () => {
    renderMoviesPage();
    expect(document.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
  });

  it("renders movies after loading", async () => {
    renderMoviesPage();
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Now Showing" }),
      ).toBeInTheDocument();
      expect(screen.getAllByText("Inception")).toHaveLength(2);
    });
  });

  it("shows movie count in header", async () => {
    mockMoviesApi.list.mockResolvedValue(mockResponse([mockMovie()], 3));
    renderMoviesPage();
    await waitFor(() => {
      expect(screen.getByText("3 movies available")).toBeInTheDocument();
    });
  });

  it("shows empty state when no movies found", async () => {
    mockMoviesApi.list.mockResolvedValue(mockResponse([], 0));
    renderMoviesPage();
    await waitFor(() => {
      expect(screen.getByText("No movies found")).toBeInTheDocument();
    });
  });

  it("shows error state when API fails", async () => {
    mockMoviesApi.list.mockRejectedValue(new Error("Network error"));
    renderMoviesPage();
    await waitFor(() => {
      expect(screen.getByText("Failed to load movies")).toBeInTheDocument();
    });
  });
});

describe("MoviesPage — search", () => {
  it("renders search input", async () => {
    renderMoviesPage();
    expect(
      screen.getByPlaceholderText("Search by title or description..."),
    ).toBeInTheDocument();
  });

  it("does not call API immediately on keystroke", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderMoviesPage();

    await waitFor(() => expect(mockMoviesApi.list).toHaveBeenCalledTimes(1));

    const input = screen.getByPlaceholderText(
      "Search by title or description...",
    );
    await user.type(input, "Inc");

    // Before debounce fires — still only 1 call
    expect(mockMoviesApi.list).toHaveBeenCalledTimes(1);
  });

  it("calls API with search term after debounce", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderMoviesPage();

    await waitFor(() => expect(mockMoviesApi.list).toHaveBeenCalledTimes(1));

    const input = screen.getByPlaceholderText(
      "Search by title or description...",
    );
    await user.type(input, "Inception");

    await act(async () => {
      vi.advanceTimersByTime(400);
    });

    await waitFor(() => {
      expect(mockMoviesApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ search: "Inception" }),
      );
    });
  });

  it("shows clear button when search has value", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderMoviesPage();

    const input = screen.getByPlaceholderText(
      "Search by title or description...",
    );
    await user.type(input, "test");

    expect(document.querySelector("button svg")).toBeInTheDocument();
  });
});

describe("MoviesPage — filters", () => {
  it("renders genre filter badges", async () => {
    renderMoviesPage();
    expect(screen.getByText("Action")).toBeInTheDocument();
    expect(screen.getByText("Sci-Fi")).toBeInTheDocument();
  });

  it("renders language filter badges", async () => {
    renderMoviesPage();
    expect(screen.getByText("English")).toBeInTheDocument();
    expect(screen.getByText("Hindi")).toBeInTheDocument();
  });

  it("calls API with genre filter when badge clicked", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderMoviesPage();

    await waitFor(() => expect(mockMoviesApi.list).toHaveBeenCalledTimes(1));

    await user.click(screen.getByText("Action"));

    await waitFor(() => {
      expect(mockMoviesApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ genre: "Action" }),
      );
    });
  });

  it("shows clear filters button when filter is active", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderMoviesPage();

    await waitFor(() => screen.getByText("Action"));
    await user.click(screen.getByText("Action"));

    await waitFor(() => {
      expect(screen.getByText("Clear filters")).toBeInTheDocument();
    });
  });

  it("clears all filters when clear button clicked", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderMoviesPage();

    await waitFor(() => screen.getByText("Action"));
    await user.click(screen.getByText("Action"));

    await waitFor(() => screen.getByText("Clear filters"));
    await user.click(screen.getByText("Clear filters"));

    await waitFor(() => {
      expect(mockMoviesApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ genre: "" }),
      );
    });
  });
});

describe("MoviesPage — URL state sync", () => {
  it("reads initial filters from URL", async () => {
    renderMoviesPage("/movies?genre=Action&language=Hindi");

    await waitFor(() => {
      expect(mockMoviesApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ genre: "Action", language: "Hindi" }),
      );
    });
  });

  it("reads initial search from URL", async () => {
    renderMoviesPage("/movies?search=Inception");

    await waitFor(() => {
      expect(mockMoviesApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ search: "Inception" }),
      );
    });
  });
});
