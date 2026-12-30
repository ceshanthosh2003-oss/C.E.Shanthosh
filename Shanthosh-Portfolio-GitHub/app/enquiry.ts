export const enquiryTypes=['Employment','Freelance project','Collaboration','General enquiry']
export function validateEnquiry(raw:string){
  try{
    const obj=JSON.parse(raw)
    if(!obj||typeof obj!=='object'||Array.isArray(obj)||obj.website)return null
    const val=(key:string,max:number,multiline=false)=>{
      const v=obj[key]??''
      if(typeof v!=='string'||v.length>max||(!multiline&&/[\r\n]/.test(v)))throw Error('Invalid field')
      return v.trim()
    }
    const name=val('name',100),email=val('email',254),message=val('message',4000,true),type=val('type',32)
    if(!name||!message||!enquiryTypes.includes(type)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||/[<>,;\s]/.test(email)||email.split('@').length!==2)return null
    return {name,email,type,message,company:val('company',120),token:val('token',2048)}
  }catch{return null}
}
