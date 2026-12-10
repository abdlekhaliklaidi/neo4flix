import {Component, OnInit, AfterViewInit, OnDestroy,ChangeDetectorRef, ElementRef, ViewChild} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {ApiService, Movie} from '../../core/api.service';
import {AuthService} from '../../core/auth.service';

@Component({
  selector: 'app-movies',
  standalone: true,
  imports: [
    FormsModule
  ],
  templateUrl: './movies.component.html',
  styleUrl: './movies.component.css'
})
export class MoviesComponent implements OnInit, AfterViewInit, OnDestroy {

@ViewChild('movieForm')
movieForm!: ElementRef<HTMLElement>;

@ViewChild('moviesSentinel')
moviesSentinel!: ElementRef<HTMLElement>;

private observer?: IntersectionObserver;

// Infinite Scroll
displayedMovies: Movie[] = [];

pageSize = 8;
currentPage = 1;
hasMoreMovies = true;

  movies: Movie[] = [];

  mode = 'title';
  query = '';
  msg = '';
  loading = false;

  scores = [1, 2, 3, 4, 5];

  savedMovieIds = new Set<number>();

  showAddMovie = false;

  availableGenres: string[] = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Drama',
  'Fantasy',
  'Horror',
  'Mystery',
  'Romance',
  'Science Fiction',
  'Thriller'
];

newMovie = {
  title: '',
  releaseYear: new Date().getFullYear(),
  description: '',
  genreName: ''
};

editingMovieId: number | null = null;

  constructor(
    private api: ApiService,
    public auth: AuthService,
    public router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
  this.load();

  if (this.isLoggedIn()) {
    this.loadSavedMovies();
  }
}

  ngAfterViewInit(): void {
  this.setupInfiniteScroll();
}

ngOnDestroy(): void {
  this.observer?.disconnect();
}

  isLoggedIn(): boolean {
  if (typeof localStorage === 'undefined') {
    return false;
  }

  const token = localStorage.getItem('token');
  const userId = this.auth.userId;

  return !!(
    token &&
    userId &&
    String(userId) !== 'null' &&
    String(userId) !== 'undefined'
  );
}

  load(): void {

  this.loading = true;
  this.msg = '';
  this.query = '';

  this.api.movies().subscribe({

    next: (movies) => {
      
      console.log('Movies received from DB:', movies.length);
      console.log('All movies:', movies);

      this.movies = movies;

      this.currentPage = 1;

      this.displayedMovies = this.movies.slice(0, 8);

      this.hasMoreMovies = this.movies.length > 8;

      console.log('Initially displayed:', this.displayedMovies.length);
      console.log('Remaining movies:', this.movies.length - this.displayedMovies.length);

      this.loading = false;

      this.cdr.detectChanges();

      setTimeout(() => {
        this.observeSentinel();
      }, 100);

    },

      error: (error) => {

        this.loading = false;

        this.handleError(error);

        this.cdr.detectChanges();
      }

    });
  }

  loadInitialMovies(): void {
  this.currentPage = 1;

  this.displayedMovies = this.movies.slice(
    0,
    this.pageSize
  );

  this.hasMoreMovies =
    this.displayedMovies.length < this.movies.length;

  this.cdr.detectChanges();
}

loadMoreMovies(): void {

  if (!this.hasMoreMovies || this.loading) {
    return;
  }

  const startIndex = this.currentPage * this.pageSize;

  const nextMovies = this.movies.slice(
    startIndex,
    startIndex + this.pageSize
  );

  console.log('📥 New movies loaded:', nextMovies.length);
  console.log('🎬 New movies:', nextMovies);

  if (nextMovies.length === 0) {
    this.hasMoreMovies = false;
    this.observer?.disconnect();
    this.cdr.detectChanges();
    return;
  }

  this.displayedMovies = [
    ...this.displayedMovies,
    ...nextMovies
  ];

  this.currentPage++;

  this.hasMoreMovies = this.displayedMovies.length < this.movies.length;

  console.log('Total displayed:', this.displayedMovies.length);
  console.log('Total received from DB:', this.movies.length);
  console.log('Remaining:', this.movies.length - this.displayedMovies.length);

  this.cdr.detectChanges();

  setTimeout(() => {
    this.observeSentinel();
  }, 100);
}

private setupInfiniteScroll(): void {

  if (typeof IntersectionObserver === 'undefined') {
    return;
  }

  this.observer = new IntersectionObserver(

    entries => {

      const entry = entries[0];

      if (entry.isIntersecting) {
        this.loadMoreMovies();
      }

    },

    {
      root: null,
      rootMargin: '0px',
      threshold: 0
    }

  );

  this.observeSentinel();
}

private observeSentinel(): void {

  if (!this.observer) {
    return;
  }

  this.observer.disconnect();

  if (
    this.hasMoreMovies &&
    !this.loading &&
    this.moviesSentinel?.nativeElement
  ) {

    this.observer.observe(
      this.moviesSentinel.nativeElement
    );

  }

}


  loadSavedMovies(): void {

  // Guest cannot load personal watchlist
  if (!this.isLoggedIn()) {
    this.savedMovieIds.clear();
    return;
  }

  this.api.savedMovies().subscribe({

    next: (movies) => {

      this.savedMovieIds = new Set(
        movies.map(movie => movie.id)
      );

      this.cdr.detectChanges();
    },

    error: (error) => {

      console.error(
        'Unable to load saved movies:',
        error
      );

      // Do not log out automatically here.
      this.cdr.detectChanges();
    }
  });
}

  saveMovie(movie: Movie): void {

    if (!this.isLoggedIn()) {
    this.msg = 'Please log in to save movies.';
    this.cdr.detectChanges();

    this.router.navigate(['/login']);
    return;
  }

    if (this.savedMovieIds.has(movie.id)) {

      this.api.removeSavedMovie(movie.id).subscribe({

        next: () => {

          this.savedMovieIds.delete(movie.id);

          this.msg = `"${movie.title}" removed from your saved movies.`;
        setTimeout(() => {

        this.msg = '';

        this.cdr.detectChanges();

      }, 2000);

          this.cdr.detectChanges();
        },

        error: (error) => {

          this.msg =
          error.status === 401
            ? 'Your session has expired. Please log in again.'
            : 'Unable to remove this movie.';

        this.cdr.detectChanges();
        setTimeout(() => {

        this.msg = '';

        this.cdr.detectChanges();

      }, 2000);

          this.cdr.detectChanges();
        }

      });

      return;
    }

    this.api.saveMovie(movie.id).subscribe({

      next: () => {

        this.savedMovieIds.add(movie.id);

        this.msg = `"${movie.title}" saved successfully.`;
        setTimeout(() => {

        this.msg = '';

        this.cdr.detectChanges();

      }, 2000);

        this.cdr.detectChanges();
      },

      error: (error) => {

        this.msg =
        error.status === 401
          ? 'Your session has expired. Please log in again.'
          : 'Unable to save this movie.';

      this.cdr.detectChanges();
      }

    });
  }

  search(): void {

    const value = this.query.trim();

    if (!value) {
      this.load();
      return;
    }

    this.loading = true;
    this.msg = '';

    let request;

    if (this.mode === 'title') {

      request = this.api.searchTitle(value);

    } else if (this.mode === 'genre') {

      request = this.api.searchGenre(value);

    } else {

      const year = Number(value);

      if (Number.isNaN(year)) {

        this.loading = false;

        this.msg =
          'Please enter a valid year.';

        this.cdr.detectChanges();

        return;
      }

      request = this.api.searchYear(year);
    }

    request.subscribe({

      next: (movies) => {

        this.movies = movies;
        this.loadInitialMovies();
        this.loading = false;

        this.cdr.detectChanges();
      },

      error: (error) => {

        this.loading = false;

        this.handleError(error);

        this.cdr.detectChanges();
      }

    });
  }


  details(id: number): void {

    this.router.navigate([
      '/movies',
      id
    ]);
  }

  rate(movie: Movie, score: number): void {

    if (!this.isLoggedIn()) {
    this.msg = 'Please log in to rate movies.';
    this.cdr.detectChanges();

    this.router.navigate(['/login']);
    return;
  }

    this.msg = `Saving your rating for "${movie.title}"`;
     setTimeout(() => {

        this.msg = '';

        this.cdr.detectChanges();

      }, 2000);

    this.cdr.detectChanges();

    console.log('Movie selected for rating:', movie);
    console.log('Movie ID:', movie?.id);
    console.log('Score:', score);

    if (movie?.id == null || !Number.isFinite(Number(movie.id))) {
        this.msg = 'Cannot rate this movie: invalid movie ID.';
        this.cdr.detectChanges();
        return;
    }

    this.api.rate(movie.id, score).subscribe({

      next: () => {

        this.msg = `You rated "${movie.title}" ${score}/5 successfully.`;
         setTimeout(() => {

        this.msg = '';

        this.cdr.detectChanges();

      }, 2000);

        this.cdr.detectChanges();

        setTimeout(() => {

          this.msg = '';

          this.cdr.detectChanges();

        }, 2500);
      },

      error: (error) => {

        if (error.status === 401) {

          this.auth.logout();

          return;
        }

        this.msg =
          typeof error.error === 'string'
            ? error.error
            : 'Unable to save your rating.';

        this.cdr.detectChanges();
      }

    });
  }
  
  editMovie(movie: Movie): void {

  this.editingMovieId = movie.id;

  this.newMovie = {
    title: movie.title,
    releaseYear: movie.releaseYear,
    description: movie.description ?? '',
    genreName: movie.genres?.[0]?.name ?? ''
  };

  this.showAddMovie = true;
  this.msg = '';

  this.cdr.detectChanges();

  setTimeout(() => {
    this.movieForm?.nativeElement.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }, 0);
  }

  deleteMovie(movie: Movie): void {

  const confirmed = confirm(
    `Are you sure you want to delete "${movie.title}"?`
  );

  if (!confirmed) {
    return;
  }

  this.loading = true;
  this.msg = '';

  this.api.deleteMovie(movie.id).subscribe({

    next: () => {

      this.movies = this.movies.filter(
        item => item.id !== movie.id
      );

      this.displayedMovies = this.displayedMovies.filter(
        item => item.id !== movie.id
      );

      this.savedMovieIds.delete(movie.id);

      this.loading = false;

      this.msg = `"${movie.title}" deleted successfully.`;

      this.cdr.detectChanges();

      setTimeout(() => {
        this.msg = '';
        this.cdr.detectChanges();
      }, 2000);
    },

    error: (error) => {

      this.loading = false;

      if (error.status === 401) {
        this.auth.logout();
        return;
      }

      this.msg = 'Unable to delete this movie.';

      this.cdr.detectChanges();
    }
  });
}

  createMovie(): void {

    const title = this.newMovie.title.trim();

    const description = this.newMovie.description.trim();

    const releaseYear = Number(this.newMovie.releaseYear);

    const genreName = this.newMovie.genreName;


    if (!title) {

      this.msg = 'Please enter a movie title.';
      this.cdr.detectChanges();
      return;
    }

    if (!releaseYear || releaseYear < 1888) {

      this.msg = 'Please enter a valid release year.';
      this.cdr.detectChanges();
      return;
    }

    if (!description) {

      this.msg = 'Please enter a movie description.';
      this.cdr.detectChanges();
      return;
    }

    if (!genreName) {
    this.msg = 'Please select a movie genre.';
    this.cdr.detectChanges();
    return;
  }

    this.loading = true;
    this.msg = '';

    const movieData = {
      title,
      releaseYear,
      description,
      genres: [
      {
        name: genreName
      }
    ]
    };

    if (this.editingMovieId !== null) {

  this.api.updateMovie(
    this.editingMovieId,
    movieData
  ).subscribe({

    next: (updatedMovie) => {

      this.movies = this.movies.map(movie => movie.id === updatedMovie.id
          ? updatedMovie
          : movie
      );
      
      this.displayedMovies = this.displayedMovies.map(movie => movie.id === updatedMovie.id
      ? updatedMovie
      : movie
  );

      this.loading = false;
      this.showAddMovie = false;
      this.editingMovieId = null;

      this.resetNewMovie();

      this.msg = `"${updatedMovie.title}" updated successfully.`;

      this.cdr.detectChanges();

      setTimeout(() => {
        this.msg = '';
        this.cdr.detectChanges();
      }, 2000);
    },

    error: (error) => {

      this.loading = false;

      if (error.status === 401) {
        this.auth.logout();
        return;
      }

      this.msg = 'Unable to update this movie.';

      this.cdr.detectChanges();
    }

  });

  return;
}

// CREATE MOVIE
this.api.createMovie(movieData).subscribe({

  next: (movie) => {

    this.movies = [
      movie,
      ...this.movies
    ];

    this.loading = false;

    this.msg = `"${movie.title}" added successfully.`;

    this.showAddMovie = false;
    this.editingMovieId = null;

    this.resetNewMovie();

    this.cdr.detectChanges();

    setTimeout(() => {
      this.msg = '';
      this.cdr.detectChanges();
    }, 2000);
  },

  error: (error) => {

    this.loading = false;

    if (error.status === 401) {
      this.auth.logout();
      return;
    }

    this.msg =
      typeof error.error === 'string'
        ? error.error
        : 'Unable to create this movie.';

    this.cdr.detectChanges();
  }

  });
}

  resetNewMovie(): void {

    this.newMovie = {
      title: '',
      releaseYear: new Date().getFullYear(),
      description: '',
      genreName: ''
    };
  }

  goToRatings(): void {

    this.router.navigate([
      '/ratings'
    ]);
  }

  goToSavedMovies(): void {

    this.router.navigate([
      '/saved-movies'
    ]);
  }


  logout(): void {

    this.auth.logout();
  }
  
  goToRecommendations(): void {
  this.router.navigate(['/recommendations']);
}

  private handleError(error: any): void {

    if (error.status === 401) {

      this.auth.logout();

      return;
    }

    if (error.status === 0) {

      this.msg = 'Cannot connect to movie server.';

      return;
    }

    this.msg = 'Unable to load movies.';
  }

  goToSecurity(): void {
  this.router.navigate(['/security']);
}
}