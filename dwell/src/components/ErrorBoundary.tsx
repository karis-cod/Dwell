import {Component,type ReactNode} from 'react';
// Stops one broken page from blanking the whole app during the demo.
export default class ErrorBoundary extends Component<{children:ReactNode},{bad:boolean}>{
state={bad:false};
static getDerivedStateFromError(){return {bad:true}}
render(){return this.state.bad?<div className="card mx-auto my-16 max-w-md text-center"><h2>Something went wrong</h2><p className="mb-4 text-soft">This page failed to load. Your data is safe.</p><button className="btn" onClick={()=>location.assign('/explore')}>Back to Explore</button></div>:this.props.children}}
