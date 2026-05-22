import { Grid2, Card, CardContent, Button, Typography, TextField, CardMedia } from "@mui/material";
const Login = () => {
  const CLIENT_ID = "56c1a04991624e04a727080779af4a71";
  const REDIRECT_URI = "http://localhost:3000/callback";
  const AUTH_URL = `https://accounts.spotify.com/authorize?client_id=${CLIENT_ID}&response_type=token&redirect_uri=${REDIRECT_URI}&scope=playlist-modify-private%20playlist-modify-public%20user-read-private%20user-read-email`;

  return (
    <Grid2
      container
      justifyContent="center"
      alignItems="center"
      style={{ minHeight: "100vh", backgroundColor: "#191414" }}
    >
      <Card
        sx={{
          width: 400,
          padding: 4,
          textAlign: "center",
          backgroundColor: "#1DB954",
          color: "#fff",
          borderRadius: 3,
        }}
        elevation={10}
      >
        <CardMedia
          component="img"
          image="https://storage.googleapis.com/pr-newsroom-wp/1/2018/11/Spotify_Logo_RGB_White.png"
          alt="Spotify Logo"
          sx={{ height: 100, objectFit: "contain", mb: 2 }}
        />
        <CardContent>
          <Typography variant="h5" gutterBottom>
            Login to Spotify
          </Typography>
          <Button
            href={AUTH_URL}
            variant="contained"
            size="large"
            sx={{
              backgroundColor: "#191414",
              color: "#1DB954",
              "&:hover": {
                backgroundColor: "#1ed760",
                color: "#fff",
              },
              mt: 2,
            }}
          >
            Login with Spotify
          </Button>
        </CardContent>
      </Card>
    </Grid2>
  );
};

export default Login;