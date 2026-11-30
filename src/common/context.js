import React, { useState, useContext, useEffect, useReducer } from 'react'
import Reducer from '../reducers';
import {Searching,ResetData} from '../actions';
import {initApp,db,firebaseValue} from './firebaseConfig';

const apiKey = process.env.REACT_APP_BOOKS_API;

const AppContext = React.createContext()

const defaultState = {
  books:[],
  isModalOpen:false
}

const AppProvider = ({ children }) => {
  const [data, dispatch] = useReducer(Reducer, defaultState)
  const [user,setUser] = useState({})  ;
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [emailError,setEmailError] = useState('');
  const [passwordError,setPasswordError] = useState('');
  const [hasAccount,setHasAccount] = useState(false);
  const [whishList,setWhishList] = useState([]);
  const [inputEmail,setInputEmail] = useState({});
  const [showToast, setShowToast] = useState(false);
  const [bookData, setBookData] = useState({})
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  //#region HANDLE LOGIN/SIGNUP & LOGOUT
  const clearInputs = () => {
    setEmail('');
    setPassword('');
  }
  const clearErrors = () => {
    setEmailError('');
    setPasswordError('');
  }
  
  const handleLogin = (e) =>{
    e.preventDefault();
    clearErrors();
    initApp
      .auth()
      .signInWithEmailAndPassword(email,password)
      .catch((err)=>{
        switch(err.code){
          case 'auth/invalid-email':
          case 'auth/user-disabled':
          case 'auth/user-not-found':
            setEmailError(err.message);
            break;
          case 'auth/wrong-password':
            setPasswordError(err.message);
            break;
          default:
            throw new Error(err + 'not found');
        }
      })
  };
  const handleSignup = (e) => {
    e.preventDefault();
    clearErrors();
    initApp
      .auth()
      .createUserWithEmailAndPassword(email,password).then((cred)=>{
        if(cred){
          db.collection('users').doc(cred.user.uid).set({
            books:[],
            email:email
          })
        }
      })
      .catch((err)=>{
        switch(err.code){
          case 'auth/email-already-in-use':
          case 'auth/invalid-email':
            setEmailError(err.message);
            break;
          case 'auth/weak-password':
            setPasswordError(err.message);
            break;
          default:
            throw new Error(err + 'not found');
        }
      })
  };
  const handleLogout = () => {
    initApp.auth().signOut();
    setWhishList([]);
  };
  //#endregion HANDLE LOGIN/SIGNUP & LOGOUT

  //#region HANDLE WISHLIST
  const addWhish = (book) =>{
    const store = db.collection('users').doc(user.uid);
    // set+merge crea il documento se manca (update fallirebbe)
    store.set({
      books: firebaseValue.arrayUnion(book)
    },{merge:true}).then(()=>{
      setWhishList((list)=> list.some((line)=>line.id === book.id) ? list : [...list,book])
    }).catch((err)=>console.log(err))
  }
  const removeWhish = (book) =>{
    const newList = whishList.filter((line)=>line.id !== book.id)
    setWhishList(newList);
    // arrayRemove richiede l'oggetto identico a quello salvato:
    // riscriviamo la lista filtrata per id
    db.collection('users').doc(user.uid)
      .set({books: newList},{merge:true})
      .catch((err)=>console.log(err))
  }

  //#endregion

  useEffect(()=>{
    const authListener = () => {
      //User State log in or log out
      initApp.auth().onAuthStateChanged((user)=>{
        if(user){
          db.collection('users').doc(user.uid).get().then((res)=>{
            const books = res.data() && res.data().books;
            setWhishList(Array.isArray(books) ? books : []);
          }).catch(()=>setWhishList([]))
          clearInputs('');
          setUser(user);
        }else{
          setUser('')
        }
      })
    };
    authListener();
  },[])

  return (
    <AppContext.Provider 
      value={{
        apiKey,
        data,
        dispatch,
        Searching,
        ResetData,
        user,
        email,
        setEmail,
        password,
        setPassword,
        handleLogin,
        handleSignup,
        handleLogout,
        whishList,
        addWhish,
        removeWhish,
        emailError,
        setEmailError,
        passwordError,
        setPasswordError,
        hasAccount,
        setHasAccount,
        inputEmail,
        setInputEmail,
        showToast,
        setShowToast,
        bookData, 
        setBookData,
        isSidebarOpen,
        setIsSidebarOpen
      }}>
      {children}
    </AppContext.Provider>
  )
}

// Export all props of AppContext value
export const useGlobalContext = () => {
  return useContext(AppContext)
}

export { AppContext, AppProvider }
