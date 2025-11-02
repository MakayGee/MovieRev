import React, { useState, useEffect } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { db } from './firebase';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs,
  query,
  orderBy,
  setDoc 
} from 'firebase/firestore';

const MovieReviewApp = () => {
  const [currentPage, setCurrentPage] = useState('login');
  const [movies, setMovies] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
      setCurrentPage('home');
    }
  }, []);

  // Load reviews when user logs in
  useEffect(() => {
    if (currentUser) {
      fetchPopularMovies();
      loadReviews();
    }
  }, [currentUser]);

  // User Authentication
  const handleLogin = async () => {
    if (!username.trim()) {
      alert('Please enter a username');
      return;
    }
    
    try {
      const userId = 'user_' + Date.now();
      const userData = { 
        id: userId, 
        name: username.trim(),
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString()
      };
      
      // Store user in Firebase
      await setDoc(doc(db, 'users', userId), userData);
      
      // Also save to localStorage
      localStorage.setItem('currentUser', JSON.stringify({ id: userId, name: username.trim() }));
      setCurrentUser({ id: userId, name: username.trim() });
      setCurrentPage('home');
    } catch (error) {
      console.error('Error creating user:', error);
      alert('Error creating user: ' + error.message);
    }
  };

  const handleLogout = async () => {
    if (currentUser) {
      try {
        // Update last logout time in Firebase
        const userRef = doc(db, 'users', currentUser.id);
        await updateDoc(userRef, {
          lastLogout: new Date().toISOString()
        });
      } catch (error) {
        console.error('Error updating logout time:', error);
      }
    }
    
    localStorage.removeItem('currentUser');
    setCurrentUser(null);
    setCurrentPage('login');
  };

  // Fetch popular movies from OMDB API
  const fetchPopularMovies = async () => {
    setLoading(true);
    try {
      const popularSearches = ['Avengers', 'Inception', 'Interstellar', 'Batman', 'Godfather'];
      const randomSearch = popularSearches[Math.floor(Math.random() * popularSearches.length)];
      const response = await fetch(`https://www.omdbapi.com/?s=${randomSearch}&apikey=90a610de`);
      const data = await response.json();
      if (data.Search) {
        setMovies(data.Search.slice(0, 8));
      }
    } catch (error) {
      console.error('Error fetching movies:', error);
    }
    setLoading(false);
  };

  // Search movies from OMDB API
  const searchMovies = async (query) => {
    if (!query.trim()) {
      fetchPopularMovies();
      return;
    }
    setLoading(true);
    try {
      console.log('Searching for:', query);
      const response = await fetch(`https://www.omdbapi.com/?s=${query}&apikey=90a610de`);
      const data = await response.json();
      console.log('API Response:', data);
      
      if (data.Response === "True" && data.Search) {
        setMovies(data.Search);
        console.log('Movies found:', data.Search.length);
      } else {
        setMovies([]);
        alert('No movies found. Try a different search term.');
        console.log('No results:', data.Error);
      }
    } catch (error) {
      console.error('Error searching movies:', error);
      alert('Error searching movies: ' + error.message);
    }
    setLoading(false);
  };

  // Load reviews from Firestore
  const loadReviews = async () => {
    try {
      const reviewsRef = collection(db, 'reviews');
      const q = query(reviewsRef, orderBy('timestamp', 'desc'));
      const querySnapshot = await getDocs(q);
      
      const reviewsData = [];
      querySnapshot.forEach((doc) => {
        reviewsData.push({ id: doc.id, ...doc.data() });
      });
      setReviews(reviewsData);
    } catch (error) {
      console.error('Error loading reviews:', error);
    }
  };

  // Add review to Firestore
  const addReview = async (movieId, movieTitle, moviePoster, rating, comment) => {
    try {
      const reviewData = {
        movieId,
        movieTitle,
        moviePoster,
        userId: currentUser.id,
        userName: currentUser.name,
        rating,
        comment,
        timestamp: new Date(),
        date: new Date().toLocaleDateString()
      };
      
      await addDoc(collection(db, 'reviews'), reviewData);
      loadReviews();
      alert('Review added successfully!');
    } catch (error) {
      console.error('Error adding review:', error);
      alert('Error adding review. Please try again.');
    }
  };

  // Update review in Firestore
  const updateReview = async (reviewId, rating, comment) => {
    try {
      const reviewRef = doc(db, 'reviews', reviewId);
      await updateDoc(reviewRef, {
        rating,
        comment,
        date: new Date().toLocaleDateString(),
        timestamp: new Date()
      });
      loadReviews();
      alert('Review updated successfully!');
    } catch (error) {
      console.error('Error updating review:', error);
      alert('Error updating review. Please try again.');
    }
  };

  // Delete review from Firestore
  const deleteReview = async (reviewId) => {
    if (window.confirm('Are you sure you want to delete this review?')) {
      try {
        await deleteDoc(doc(db, 'reviews', reviewId));
        loadReviews();
        alert('Review deleted successfully!');
      } catch (error) {
        console.error('Error deleting review:', error);
        alert('Error deleting review. Please try again.');
      }
    }
  };

  const getMovieReviews = (movieId) => {
    return reviews.filter(r => r.movieId === movieId);
  };

  const getUserReviews = () => {
    return reviews.filter(r => r.userId === currentUser.id);
  };

  // Login Page
  const LoginPage = () => (
    <div className="container">
      <div className="row justify-content-center align-items-center" style={{minHeight: '80vh'}}>
        <div className="col-md-6">
          <div className="card shadow-lg">
            <div className="card-body p-5">
              <div className="text-center mb-4">
                <h1 className="display-4">🎬</h1>
                <h2 className="mb-3">MovieReview</h2>
                <p className="text-muted">Welcome! Please enter your username to continue</p>
              </div>
              
              <div className="mb-3">
                <label className="form-label">Username</label>
                <input 
                  type="text" 
                  className="form-control form-control-lg" 
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                  autoFocus
                />
              </div>
              
              <button 
                className="btn btn-primary btn-lg w-100" 
                onClick={handleLogin}
              >
                Continue
              </button>
              
              <div className="mt-4 text-center">
                <small className="text-muted">
                  Join our community of movie enthusiasts!
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Navigation Component
  const Navigation = () => (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark mb-4">
      <div className="container">
        <span className="navbar-brand" style={{cursor: 'pointer'}} onClick={() => setCurrentPage('home')}>
          🎬 MovieReview
        </span>
        <div className="navbar-nav ms-auto">
          <button className={`nav-link btn btn-link ${currentPage === 'home' ? 'active' : ''}`} 
                  onClick={() => setCurrentPage('home')}>Home</button>
          <button className={`nav-link btn btn-link ${currentPage === 'browse' ? 'active' : ''}`} 
                  onClick={() => setCurrentPage('browse')}>Browse Movies</button>
          <button className={`nav-link btn btn-link ${currentPage === 'myReviews' ? 'active' : ''}`} 
                  onClick={() => setCurrentPage('myReviews')}>My Reviews</button>
          <button className={`nav-link btn btn-link ${currentPage === 'allReviews' ? 'active' : ''}`} 
                  onClick={() => setCurrentPage('allReviews')}>All Reviews</button>
          <button className={`nav-link btn btn-link ${currentPage === 'about' ? 'active' : ''}`} 
                  onClick={() => setCurrentPage('about')}>About</button>
          <span className="navbar-text me-3">
            👤 {currentUser?.name}
          </span>
          <button className="btn btn-outline-light btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </nav>
  );

  // Home Page
  const HomePage = () => (
    <div className="container">
      <div className="text-center mb-5 py-5">
        <h1 className="display-4 mb-3">Welcome to MovieReview</h1>
        <p className="lead">Discover, review, and share your favorite movies</p>
        <button className="btn btn-primary btn-lg mt-3" onClick={() => setCurrentPage('browse')}>
          Start Browsing Movies
        </button>
      </div>

      <div className="row mt-5">
        <div className="col-md-4 mb-4">
          <div className="card text-center h-100">
            <div className="card-body">
              <div className="mb-3" style={{fontSize: '3rem'}}>🎥</div>
              <h5 className="card-title">Browse Movies</h5>
              <p className="card-text">Explore thousands of movies stored in our database</p>
            </div>
          </div>
        </div>
        <div className="col-md-4 mb-4">
          <div className="card text-center h-100">
            <div className="card-body">
              <div className="mb-3" style={{fontSize: '3rem'}}>⭐</div>
              <h5 className="card-title">Write Reviews</h5>
              <p className="card-text">Share your thoughts and rate movies</p>
            </div>
          </div>
        </div>
        <div className="col-md-4 mb-4">
          <div className="card text-center h-100">
            <div className="card-body">
              <div className="mb-3" style={{fontSize: '3rem'}}>👥</div>
              <h5 className="card-title">Read Reviews</h5>
              <p className="card-text">See what others think about movies</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <h3 className="mb-4">Recent Reviews</h3>
        {reviews.length === 0 ? (
          <div className="alert alert-info">No reviews yet. Be the first to write one!</div>
        ) : (
          reviews.slice(0, 3).map(review => (
            <div key={review.id} className="card mb-3">
              <div className="card-body">
                <div className="d-flex justify-content-between">
                  <div className="flex-grow-1">
                    <h5 className="card-title">{review.movieTitle}</h5>
                    <div className="mb-2">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} style={{color: i < review.rating ? '#ffc107' : '#ddd', fontSize: '1.2rem'}}>★</span>
                      ))}
                    </div>
                    <p className="card-text">{review.comment}</p>
                    <small className="text-muted">By {review.userName} on {review.date}</small>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  // Browse Movies Page
  const BrowseMoviesPage = () => (
    <div className="container">
      <h2 className="mb-4">Browse Movies</h2>
      
      <div className="row mb-4">
        <div className="col-md-8 mx-auto">
          <div className="input-group">
            <input 
              type="text" 
              className="form-control" 
              placeholder="Search for movies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && searchMovies(searchQuery)}
            />
            <button className="btn btn-primary" onClick={() => searchMovies(searchQuery)}>
              Search
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Fetching and storing movies...</p>
        </div>
      ) : (
        <div className="row">
          {movies.length === 0 ? (
            <div className="col-12">
              <div className="alert alert-warning">No movies found. Try searching for movies.</div>
            </div>
          ) : (
            movies.map(movie => (
              <div key={movie.imdbID} className="col-md-3 mb-4">
                <div className="card h-100" style={{cursor: 'pointer'}} 
                     onClick={() => { setSelectedMovie(movie); setCurrentPage('movieDetail'); }}>
                  <img 
                    src={movie.Poster !== 'N/A' ? movie.Poster : 'https://via.placeholder.com/300x450?text=No+Poster'} 
                    className="card-img-top" 
                    alt={movie.Title}
                    style={{height: '350px', objectFit: 'cover'}}
                  />
                  <div className="card-body">
                    <h6 className="card-title">{movie.Title}</h6>
                    <p className="card-text text-muted small">{movie.Year}</p>
                    <div className="mt-2">
                      {getMovieReviews(movie.imdbID).length > 0 && (
                        <small className="text-muted">
                          {getMovieReviews(movie.imdbID).length} review(s)
                        </small>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );

  // Movie Detail Page
  const MovieDetailPage = () => {
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [editingReview, setEditingReview] = useState(null);
    const movieReviews = getMovieReviews(selectedMovie.imdbID);

    const handleSubmit = () => {
      if (!comment.trim()) {
        alert('Please write a comment');
        return;
      }
      if (editingReview) {
        updateReview(editingReview.id, rating, comment);
        setEditingReview(null);
      } else {
        addReview(selectedMovie.imdbID, selectedMovie.Title, selectedMovie.Poster, rating, comment);
      }
      setRating(5);
      setComment('');
    };

    const handleEdit = (review) => {
      setEditingReview(review);
      setRating(review.rating);
      setComment(review.comment);
    };

    return (
      <div className="container">
        <button className="btn btn-secondary mb-4" onClick={() => setCurrentPage('browse')}>
          ← Back to Browse
        </button>

        <div className="row">
          <div className="col-md-4">
            <img 
              src={selectedMovie.Poster !== 'N/A' ? selectedMovie.Poster : 'https://via.placeholder.com/300x450?text=No+Poster'} 
              className="img-fluid rounded"
              alt={selectedMovie.Title}
            />
          </div>
          <div className="col-md-8">
            <h2>{selectedMovie.Title}</h2>
            <p className="text-muted">{selectedMovie.Year} • {selectedMovie.Type}</p>
            
            <div className="mt-4">
              <h4>Write a Review</h4>
              <div className="mb-3">
                <label className="form-label">Rating</label>
                <div>
                  {[1, 2, 3, 4, 5].map(star => (
                    <span 
                      key={star}
                      style={{fontSize: '2rem', cursor: 'pointer', color: star <= rating ? '#ffc107' : '#ddd'}}
                      onClick={() => setRating(star)}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label">Your Review</label>
                <textarea 
                  className="form-control" 
                  rows="4"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your thoughts about this movie..."
                ></textarea>
              </div>
              <button className="btn btn-primary" onClick={handleSubmit}>
                {editingReview ? 'Update Review' : 'Submit Review'}
              </button>
              {editingReview && (
                <button className="btn btn-secondary ms-2" onClick={() => {
                  setEditingReview(null);
                  setRating(5);
                  setComment('');
                }}>
                  Cancel
                </button>
              )}
            </div>

            <div className="mt-5">
              <h4>Reviews ({movieReviews.length})</h4>
              {movieReviews.length === 0 ? (
                <div className="alert alert-info">No reviews yet. Be the first to review!</div>
              ) : (
                movieReviews.map(review => (
                  <div key={review.id} className="card mb-3">
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-start">
                        <div className="flex-grow-1">
                          <div className="mb-2">
                            {[...Array(5)].map((_, i) => (
                              <span key={i} style={{color: i < review.rating ? '#ffc107' : '#ddd', fontSize: '1.2rem'}}>★</span>
                            ))}
                          </div>
                          <p className="card-text">{review.comment}</p>
                          <small className="text-muted">By {review.userName} on {review.date}</small>
                        </div>
                        {review.userId === currentUser.id && (
                          <div>
                            <button className="btn btn-sm btn-outline-primary me-2" onClick={() => handleEdit(review)}>
                              Edit
                            </button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => deleteReview(review.id)}>
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // My Reviews Page
  const MyReviewsPage = () => {
    const userReviews = getUserReviews();

    return (
      <div className="container">
        <h2 className="mb-4">My Reviews ({userReviews.length})</h2>
        {userReviews.length === 0 ? (
          <div className="alert alert-info">
            You haven't written any reviews yet. Start by browsing movies!
          </div>
        ) : (
          userReviews.map(review => (
            <div key={review.id} className="card mb-3">
              <div className="card-body">
                <div className="row">
                  <div className="col-md-2">
                    <img 
                      src={review.moviePoster !== 'N/A' ? review.moviePoster : 'https://via.placeholder.com/150x200?text=No+Poster'} 
                      className="img-fluid rounded"
                      alt={review.movieTitle}
                    />
                  </div>
                  <div className="col-md-10">
                    <h5 className="card-title">{review.movieTitle}</h5>
                    <div className="mb-2">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} style={{color: i < review.rating ? '#ffc107' : '#ddd', fontSize: '1.2rem'}}>★</span>
                      ))}
                    </div>
                    <p className="card-text">{review.comment}</p>
                    <small className="text-muted">Reviewed on {review.date}</small>
                    <div className="mt-3">
                      <button 
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => deleteReview(review.id)}
                      >
                        Delete Review
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    );
  };

  // All Reviews Page
  const AllReviewsPage = () => (
    <div className="container">
      <h2 className="mb-4">All Reviews ({reviews.length})</h2>
      {reviews.length === 0 ? (
        <div className="alert alert-info">
          No reviews yet. Be the first to write one!
        </div>
      ) : (
        reviews.map(review => (
          <div key={review.id} className="card mb-3">
            <div className="card-body">
              <div className="row">
                <div className="col-md-2">
                  <img 
                    src={review.moviePoster !== 'N/A' ? review.moviePoster : 'https://via.placeholder.com/150x200?text=No+Poster'} 
                    className="img-fluid rounded"
                    alt={review.movieTitle}
                  />
                </div>
                <div className="col-md-10">
                  <h5 className="card-title">{review.movieTitle}</h5>
                  <div className="mb-2">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} style={{color: i < review.rating ? '#ffc107' : '#ddd', fontSize: '1.2rem'}}>★</span>
                    ))}
                  </div>
                  <p className="card-text">{review.comment}</p>
                  <small className="text-muted">By {review.userName} on {review.date}</small>
                </div>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );

  // About Page
  const AboutPage = () => (
    <div className="container">
      <h2 className="mb-6">About MovieReview</h2>
      <div className="card">
        <div className="card-body">
          <h5 className="card-title">Welcome to MovieReview Platform</h5>
          <p className="card-text">
            MovieReview is a community-driven platform where movie enthusiasts can share their thoughts, 
            rate films, and discover new movies based on reviews from fellow viewers.
          </p>
          
          <p className="mt-6">
            <strong>Current User:</strong> {currentUser.name} (ID: {currentUser.id})
          </p>
          
          <div className="alert alert-success mt-3">
            <strong>Connected to Firebase Firestore!</strong> Users and reviews are stored in the cloud.
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{minHeight: '100vh', backgroundColor: '#f8f9fa'}}>
      {!currentUser ? (
        <LoginPage />
      ) : (
        <>
          <Navigation />
          
          {currentPage === 'home' && <HomePage />}
          {currentPage === 'browse' && <BrowseMoviesPage />}
          {currentPage === 'movieDetail' && selectedMovie && <MovieDetailPage />}
          {currentPage === 'myReviews' && <MyReviewsPage />}
          {currentPage === 'allReviews' && <AllReviewsPage />}
          {currentPage === 'about' && <AboutPage />}
          
          <footer className="bg-dark text-white text-center py-3 mt-5">
            <div className="container">
              <p className="mb-0">© 2025 MovieReview Platform. All rights reserved.</p>
            </div>
          </footer>
        </>
      )}
    </div>
  );
};

export default MovieReviewApp;