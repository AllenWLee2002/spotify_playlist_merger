import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Grid2, Card, CardContent, Button, Typography, TextField, CardMedia } from "@mui/material";

//https://open.spotify.com/playlist/0MZ1iEBn0HeLCPNG5c5PRh?si=596ade7a693e4304
//https://open.spotify.com/playlist/2lFSSrg9piKOOZsalbJBR1?si=2cd09c63986945eb
const Dashboard = () => {
  const [token, setToken] = useState("");
  const [userData, setUserData] = useState(null);
  const [playlist1link, setPlayList1] = useState("");
  const [playlist2link, setPlayList2] = useState("");
  const [playlist1info, setPlayListinfo1] = useState(null);
  const [playlist2info, setPlayListinfo2] = useState(null);
  const [track1info, settrackListinfo1] = useState([]);
  const [track2info, settrackListinfo2] = useState([]);

  const navigate = useNavigate();

  useEffect(() => {
    const hash = window.location.hash;
    let token = window.localStorage.getItem("token");

    if (!token && hash) {
      token = hash
        .substring(1)
        .split("&")
        .find((elem) => elem.startsWith("access_token"))
        ?.split("=")[1];

      if (token) {
        window.localStorage.setItem("token", token);
        window.location.hash = "";
        setToken(token); // triggers the second useEffect
      }
    } else if (token) {
      setToken(token); // triggers second useEffect if token already exists
    }
  }, []);

  useEffect(() => {
    if (!token) return;

    axios
      .get("https://api.spotify.com/v1/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((response) => {
        setUserData(response.data);
      })
      .catch((error) => {
        console.error("Error fetching user data:", error);
        setToken("");
        window.localStorage.removeItem("token");
        alert("Session expired. Please log in again.");
        navigate("/");
      });
  }, [token, navigate]);

  const getPlaylistId = (link) => {
    const regex = /playlist\/([a-zA-Z0-9]+)(\?.*)?/;
    const match = link.match(regex);
    return match ? match[1] : null;
  };

  const fetchPlaylist = async (playlistId) => {
    const response = await axios.get(
      `https://api.spotify.com/v1/playlists/${playlistId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  };

  const handlePlaylists = async () => {
    if (!playlist1link || !playlist2link) {
      alert("Please provide both playlist links");
      return;
    }

    try {
      const playlistId1 = getPlaylistId(playlist1link);
      const playlistId2 = getPlaylistId(playlist2link);

      if (!playlistId1 || !playlistId2) {
        alert("Invalid playlist links");
        return;
      }

      const [playlist1, playlist2] = await Promise.all([
        fetchPlaylist(playlistId1),
        fetchPlaylist(playlistId2),
      ]);
      console.log(playlist1);
      console.log(playlist2);
      console.log(userData);
      setPlayListinfo1([playlist1.name, playlist1.images[0]?.url]);
      setPlayListinfo2([playlist2.name, playlist2.images[0]?.url]);

      var tracks1 = [];
      var offset = 0;
      var pagesize = 100;
      var continueloop = true;
      var result = await getplaylisttracks(playlistId1, pagesize, offset);
      do {    
          try {
              tracks1 = tracks1.concat(result)
              if(offset < playlist1.tracks.total) {
                offset = offset+pagesize;
                result = await getplaylisttracks(playlistId1, pagesize , offset);
              }
              else {
                continueloop = false;
              }
          }
          catch(e) { 
            continueloop = false;
          }
      } 
      while(continueloop);
      settrackListinfo1(tracks1);

      var tracks2 = [];
      offset = 0;
      pagesize = 100;
      continueloop = true;
      result = await getplaylisttracks(playlistId2, pagesize, offset);
      do {    
          try {
              tracks2 = tracks2.concat(result)
              if(offset < playlist2.tracks.total) {
                offset = offset+pagesize;
                result = await getplaylisttracks(playlistId2, pagesize , offset);
              }
              else {
                  continueloop = false;
              }
          }
          catch(e) { 
            continueloop = false;
          }
      } 
      while(continueloop);
      settrackListinfo2(tracks2);
      console.log(track1info);
      console.log(track2info);
    } catch (error) {
      console.error("Error fetching playlists:", error);
      alert("Failed to fetch playlist data. Please check the links or token.");
    }
  };

  const getplaylisttracks = async (playlistid, pagesize, offset) => {
    var trackList = [];
    try {
      const response = await axios.get(
        `https://api.spotify.com/v1/playlists/${playlistid}/tracks`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            limit: pagesize, // max is 100 per request
            offset: offset
          },
        }
      );

      const tracks = response.data.items;
      tracks.forEach((item) => {
        const track = item.track;
        if (track && track.uri) {
          trackList.push(track.uri);
        }
      });
      return trackList;
    } catch (error) {
      console.error('Error:', error.response?.data || error.message);
    }
  }

  const addSongs = async () => {
    try {
      const response = await axios.post(
        `https://api.spotify.com/v1/users/${userData.id}/playlists`,
        { 
          "name": playlist1info[0] + " + " + playlist2info[0],
          "description": "This playlist contains the songs from both " + playlist1info[0] + " and " + playlist2info[0],
          "public": false
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          }
        }
      );
  
      console.log(response.data.id);

      const newPlaylist = new Set();

      track1info.forEach(track => newPlaylist.add(track));
      track2info.forEach(track => newPlaylist.add(track));

      var uris = Array.from(newPlaylist).filter(uri => typeof uri === "string" && uri.startsWith("spotify:track:"));
      const CHUNK_SIZE = 100;
      for (let i = 0; i < uris.length; i += CHUNK_SIZE) {
        const chunk = uris.slice(i, i + CHUNK_SIZE);
        console.log(chunk);
        const res = await axios.post(`https://api.spotify.com/v1/playlists/${response.data.id}/tracks`,
          { 
            uris: chunk 
          }, 
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
        console.log("Response for chunk:", res.status);
      }
    } catch (error) {
      console.error("Error fetching playlists:", error);
      alert("Failed to fetch playlist data. Please check the links or token.");
    }
  };

  const removeSongs = async () => {
    try {
      const response = await axios.post(
        `https://api.spotify.com/v1/users/${userData.id}/playlists`,
        { 
          "name": playlist1info[0] + " + " + playlist2info[0],
          "description": "This playlist contains only songs from " + playlist1info[0],
          "public": false
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          }
        }
      );
  
      console.log(response.data.id);

      const newPlaylist = new Set();

      track1info.forEach(track => newPlaylist.add(track));
      track2info.forEach(track => newPlaylist.delete(track));

      var uris = Array.from(newPlaylist).filter(uri => typeof uri === "string" && uri.startsWith("spotify:track:"));
      const CHUNK_SIZE = 100;
      for (let i = 0; i < uris.length; i += CHUNK_SIZE) {
        const chunk = uris.slice(i, i + CHUNK_SIZE);
        console.log(chunk);
        const res = await axios.post(`https://api.spotify.com/v1/playlists/${response.data.id}/tracks`,
          { 
            uris: chunk 
          }, 
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
        console.log("Response for chunk:", res.status);
      }
    } catch (error) {
      console.error("Error fetching playlists:", error);
      alert("Failed to fetch playlist data. Please check the links or token.");
    }
  }

  const logout = () => {
    setToken("");
    window.localStorage.removeItem("token");
    navigate("/");
  };

  return (
    <div>
      {userData ? (
        <Grid2
        container
        justifyContent="center"
        alignItems="center"
        style={{ minHeight: "100vh", backgroundColor: "#191414" }}
        >
          <CardContent>
            <Typography color="#fff" variant="h3">Welcome, {userData.display_name}</Typography>
            <Typography color="#fff">Email: {userData.email}</Typography>
            <Button onClick={logout} variant="contained" color="secondary">
              Logout
            </Button>
            <Grid2 container spacing={3} style={{ marginTop: "20px" }}>
              {/* Playlist 1 */}
              <Grid2 item xs={12} md={6}>
                <Card>
                  <CardContent style={{backgroundColor:"#808080"}}>
                    <TextField
                      label="Playlist 1 Link"
                      variant="standard"
                      value={playlist1link}
                      onChange={(e) => setPlayList1(e.target.value)}
                      fullWidth
                    />
                  </CardContent>
                  {playlist1info && (
                    <CardContent style={{backgroundColor:"#808080"}}>
                      <Typography variant="h5">{playlist1info[0]}</Typography>
                      <CardMedia
                        component="img"
                        height="140"
                        image={playlist1info[1]}
                        alt={playlist1info[0]}
                      />
                    </CardContent>
                  )}
                </Card>
              </Grid2>
              {/* Playlist 2 */}
              <Grid2 item xs={12} md={6}>
                <Card>
                  <CardContent style={{backgroundColor:"#808080"}}>
                    <TextField
                      label="Playlist 2 Link"
                      variant="standard"
                      value={playlist2link}
                      onChange={(e) => setPlayList2(e.target.value)}
                      fullWidth
                    />
                  </CardContent>
                  {playlist2info && (
                    <CardContent style={{backgroundColor:"#808080"}}>
                      <Typography variant="h5">{playlist2info[0]}</Typography>
                      <CardMedia
                        component="img"
                        height="140"
                        image={playlist2info[1]}
                        alt={playlist2info[0]}
                      />
                    </CardContent>
                  )}
                </Card>
              </Grid2>
            </Grid2>
            <Button
              onClick={handlePlaylists}
              variant="outlined"
              style={{ marginTop: "20px" }}
            >
              Submit Playlists
            </Button>
            {/* Options*/}
              <Grid2>
                <CardContent>
                  <Button
                    onClick={addSongs}
                    variant="outlined"
                    style={{ marginTop: "10px" }}
                  >
                    +
                  </Button>
                  <Button
                    onClick={removeSongs}
                    variant="outlined"
                    style={{ marginTop: "10px" }}
                  >
                    -
                  </Button>
                </CardContent>
              </Grid2>
          </CardContent>
        </Grid2>
      ) : (
        <h1>Loading...</h1>
      )}
    </div>
  );
};

export default Dashboard;
